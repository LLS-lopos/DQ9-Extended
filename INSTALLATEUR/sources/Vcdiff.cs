// Décodeur VCDIFF (RFC 3284), le format des patchs .xdelta.
// Prend en charge la table de codes par défaut, les caches d'adresses et la somme Adler-32 de xdelta3.
// La compression secondaire (option -S de xdelta3) n'est pas prise en charge : un message clair est donné.
using System;
using System.Collections.Generic;

namespace DQ9ExtendedPatcher
{
    public class VcdiffException : Exception
    {
        public VcdiffException(string message) : base(message) { }
    }

    public static class Vcdiff
    {
        struct Instr { public int Type, Size, Mode; public Instr(int t, int s, int m) { Type = t; Size = s; Mode = m; } }
        const int ADD = 1, COPY = 2, RUN = 3;

        static Instr[,] table;

        static Instr[,] Table()
        {
            if (table != null) return table;
            Instr[,] t = new Instr[256, 2];
            t[0, 0] = new Instr(RUN, 0, 0);
            int k = 1;
            for (int s = 0; s <= 17; s++) t[k++, 0] = new Instr(ADD, s, 0);
            for (int m = 0; m < 9; m++)
            {
                t[k++, 0] = new Instr(COPY, 0, m);
                for (int s = 4; s <= 18; s++) t[k++, 0] = new Instr(COPY, s, m);
            }
            for (int m = 0; m < 6; m++)
                for (int a = 1; a <= 4; a++)
                    for (int c = 4; c <= 6; c++) { t[k, 0] = new Instr(ADD, a, 0); t[k++, 1] = new Instr(COPY, c, m); }
            for (int m = 6; m < 9; m++)
                for (int a = 1; a <= 4; a++) { t[k, 0] = new Instr(ADD, a, 0); t[k++, 1] = new Instr(COPY, 4, m); }
            for (int m = 0; m < 9; m++) { t[k, 0] = new Instr(COPY, 4, m); t[k++, 1] = new Instr(ADD, 1, 0); }
            table = t;
            return t;
        }

        class Reader
        {
            public byte[] B; public long I; public long End;
            public Reader(byte[] b, long start, long end) { B = b; I = start; End = end; }
            public byte Byte()
            {
                if (I >= End) throw new VcdiffException("patch incomplet");
                return B[I++];
            }
            public long Int()
            {
                long v = 0;
                for (int n = 0; n < 10; n++)
                {
                    byte c = Byte();
                    v = (v << 7) + (c & 0x7f);
                    if ((c & 0x80) == 0) return v;
                }
                throw new VcdiffException("nombre invalide dans le patch");
            }
        }

        static long Header(byte[] p)
        {
            if (p.Length < 5 || p[0] != 0xD6 || p[1] != 0xC3 || p[2] != 0xC4)
                throw new VcdiffException("ce fichier n'est pas un patch xdelta");
            Reader r = new Reader(p, 4, p.Length);
            byte hi = r.Byte();
            if ((hi & 1) != 0) throw new VcdiffException("patch compressé (xdelta3 -S) non pris en charge");
            if ((hi & 2) != 0) throw new VcdiffException("table de codes personnalisée non prise en charge");
            if ((hi & 4) != 0) { long n = r.Int(); r.I += n; }
            return r.I;
        }

        /// <summary>Taille du fichier produit par le patch.</summary>
        public static long TargetSize(byte[] patch)
        {
            Reader r = new Reader(patch, Header(patch), patch.Length);
            long total = 0;
            while (r.I < r.End)
            {
                byte wi = r.Byte();
                if ((wi & 3) != 0) { r.Int(); r.Int(); }
                long deltaLen = r.Int();
                long start = r.I;
                total += r.Int();
                r.I = start + deltaLen;
            }
            return total;
        }

        /// <summary>Applique le patch. progress reçoit un pourcentage de 0 à 100.</summary>
        public static byte[] Apply(byte[] source, byte[] patch, Action<int> progress)
        {
            Instr[,] tab = Table();
            long size = TargetSize(patch);
            if (size > int.MaxValue) throw new VcdiffException("fichier produit trop grand");
            byte[] output = new byte[size];
            long outPos = 0;
            Reader r = new Reader(patch, Header(patch), patch.Length);
            int last = -1;
            while (r.I < r.End)
            {
                byte wi = r.Byte();
                byte[] seg = null; long segPos = 0, segLen = 0;
                if ((wi & 3) != 0)
                {
                    segLen = r.Int(); segPos = r.Int();
                    seg = (wi & 1) != 0 ? source : output;
                    if (segPos + segLen > ((wi & 1) != 0 ? source.LongLength : outPos))
                        throw new VcdiffException("ce patch ne correspond pas à cette ROM");
                }
                r.Int();
                long tlen = r.Int();
                if (r.Byte() != 0) throw new VcdiffException("patch compressé (xdelta3 -S) non pris en charge");
                long dl = r.Int(), il = r.Int(), al = r.Int();
                if ((wi & 4) != 0) r.I += 4;
                Reader data = new Reader(patch, r.I, r.I + dl);
                Reader ins = new Reader(patch, r.I + dl, r.I + dl + il);
                Reader adr = new Reader(patch, r.I + dl + il, r.I + dl + il + al);
                if (adr.End > patch.Length) throw new VcdiffException("patch incomplet");
                r.I += dl + il + al;
                long winStart = outPos, winEnd = outPos + tlen;
                long[] near = new long[4]; long[] same = new long[256 * 3]; int nextNear = 0;
                while (ins.I < ins.End)
                {
                    byte code = ins.Byte();
                    for (int slot = 0; slot < 2; slot++)
                    {
                        Instr instr = tab[code, slot];
                        if (instr.Type == 0) continue;
                        long n = instr.Size == 0 ? ins.Int() : instr.Size;
                        if (outPos + n > winEnd) throw new VcdiffException("patch invalide");
                        if (instr.Type == ADD)
                        {
                            if (data.I + n > data.End) throw new VcdiffException("patch incomplet");
                            Buffer.BlockCopy(patch, (int)data.I, output, (int)outPos, (int)n);
                            data.I += n; outPos += n;
                        }
                        else if (instr.Type == RUN)
                        {
                            byte c = data.Byte();
                            for (long j = 0; j < n; j++) output[outPos++] = c;
                        }
                        else
                        {
                            long here = segLen + (outPos - winStart), a;
                            if (instr.Mode == 0) a = adr.Int();
                            else if (instr.Mode == 1) a = here - adr.Int();
                            else if (instr.Mode < 6) a = near[instr.Mode - 2] + adr.Int();
                            else a = same[(instr.Mode - 6) * 256 + adr.Byte()];
                            near[nextNear] = a; nextNear = (nextNear + 1) % 4;
                            same[a % (256 * 3)] = a;
                            if (a < 0 || a >= here) throw new VcdiffException("ce patch ne correspond pas à cette ROM");
                            if (a + n <= segLen)
                            {
                                Buffer.BlockCopy(seg, (int)(segPos + a), output, (int)outPos, (int)n);
                                outPos += n;
                            }
                            else
                            {
                                for (long j = 0; j < n; j++, a++)
                                    output[outPos++] = a < segLen ? seg[segPos + a] : output[winStart + a - segLen];
                            }
                        }
                    }
                }
                if (outPos != winEnd) throw new VcdiffException("patch invalide");
                int pc = (int)(outPos * 100 / Math.Max(1, size));
                if (pc != last && progress != null) { progress(pc); last = pc; }
            }
            return output;
        }
    }
}
