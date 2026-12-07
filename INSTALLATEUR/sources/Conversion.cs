// Le cœur de l'installateur, sans fenêtre : reconnaître la ROM, choisir le nom, appliquer le patch, vérifier, écrire.
// La fenêtre et le mode de contrôle en ligne de commande (--tester) utilisent exactement ce code.
using System;
using System.IO;
using System.Security.Cryptography;
using System.Text;

namespace DQ9ExtendedPatcher
{
    public static class Conversion
    {
        static readonly string[] ExtensionsSauvegarde = { ".sav", ".dsv", ".nds", ".srm", ".dss", ".duc", ".bak", ".sv" };

        /// <summary>Code du jeu (en-tête, 4 lettres) et SHA-256 du fichier.</summary>
        public static string[] Analyser(string chemin)
        {
            string code = null, hash;
            using (FileStream f = File.OpenRead(chemin))
            {
                byte[] entete = new byte[16];
                if (f.Read(entete, 0, 16) == 16) code = Encoding.ASCII.GetString(entete, 12, 4);
                f.Position = 0;
                using (SHA256 sha = SHA256.Create()) hash = Hex(sha.ComputeHash(f));
            }
            return new[] { code, hash };
        }

        /// <summary>Région reconnue (par l'en-tête ou l'empreinte), ou null.</summary>
        public static RegionRom Reconnaitre(Manifeste m, string[] analyse, out bool originale, out bool dejaExtended)
        {
            originale = dejaExtended = false;
            RegionRom trouvee = null;
            foreach (RegionRom reg in m.Regions)
            {
                if (reg.Code == analyse[0] || reg.OriginalSha256 == analyse[1] || reg.FinalSha256 == analyse[1])
                {
                    trouvee = reg;
                    originale = reg.OriginalSha256 == analyse[1];
                    dejaExtended = reg.FinalSha256 == analyse[1];
                    if (originale || dejaExtended) break;
                }
            }
            return trouvee;
        }

        /// <summary>Nom du fichier .nds à créer. Vide : le nom par défaut. Null : nom invalide.</summary>
        public static string NomSortie(string saisie, string defaut)
        {
            string nom = (saisie ?? "").Trim();
            if (nom.Length == 0) return defaut;
            if (nom.IndexOfAny(Path.GetInvalidFileNameChars()) >= 0) return null;
            string ext = Path.GetExtension(nom).ToLowerInvariant();
            if (Array.IndexOf(ExtensionsSauvegarde, ext) >= 0) nom = Path.GetFileNameWithoutExtension(nom);
            nom = nom.TrimEnd('.', ' ');
            return nom.Length == 0 ? null : nom + ".nds";
        }

        /// <summary>
        /// Applique le patch et écrit la ROM. Renvoie un message d'erreur (string), ou true/false : ROM officielle vérifiée ou non.
        /// La ROM originale est seulement lue. Le fichier de sortie n'est jamais remplacé (FileMode.CreateNew).
        /// </summary>
        public static object Executer(Manifeste m, string rom, RegionRom region, string patchManuel, string sortie, Action<int, string> progres)
        {
            bool manuel = !string.IsNullOrEmpty(patchManuel);
            if (File.Exists(sortie)) return Textes.Get("err_existe", sortie);
            progres(0, Textes.Get("lecture"));
            byte[] source = File.ReadAllBytes(rom);
            byte[] patch = manuel ? File.ReadAllBytes(patchManuel) : m.LirePatch(region);
            if (manuel)
            {
                // Un patch officiel choisi à la main ne s'applique qu'à la ROM originale de sa région.
                string hp, hr;
                using (SHA256 sha = SHA256.Create()) { hp = Hex(sha.ComputeHash(patch)); hr = Hex(sha.ComputeHash(source)); }
                foreach (RegionRom reg in m.Regions)
                    if (reg.PatchSha256 == hp && reg.OriginalSha256 != hr)
                        return Textes.Get("err_mauvais_patch", Textes.Get("region_" + reg.Id));
            }
            byte[] resultat;
            try
            {
                resultat = Vcdiff.Apply(source, patch, delegate(int pc) { progres(pc * 9 / 10, Textes.Get("application", pc)); });
            }
            catch (VcdiffException ex) { return Textes.Get("err_application", ex.Message); }
            source = patch = null;
            progres(92, Textes.Get("verif_resultat"));
            string hash;
            using (SHA256 sha = SHA256.Create()) hash = Hex(sha.ComputeHash(resultat));
            bool officiel = false;
            foreach (RegionRom reg in m.Regions) if (reg.FinalSha256 == hash) officiel = true;
            if (!manuel && hash != region.FinalSha256) return Textes.Get("err_resultat");
            progres(95, Textes.Get("ecriture"));
            using (FileStream f = new FileStream(sortie, FileMode.CreateNew, FileAccess.Write))
                f.Write(resultat, 0, resultat.Length);
            progres(100, "");
            return officiel;
        }

        public static string Hex(byte[] h)
        {
            StringBuilder sb = new StringBuilder(h.Length * 2);
            foreach (byte b in h) sb.Append(b.ToString("x2"));
            return sb.ToString();
        }

        /// <summary>
        /// Mode de contrôle : "DQ9 Extended Patcher.exe" --tester rom dossier [nom] [--patch fichier.xdelta]
        /// Écrit le résultat dans resultat_test.txt à côté du programme. Code de sortie 0 si la conversion a réussi.
        /// </summary>
        public static int Tester(string[] args)
        {
            StringBuilder log = new StringBuilder();
            int code = 1;
            try
            {
                Manifeste m = Manifeste.Charger();
                string rom = args[1], dossier = args[2], nom = "", patch = null;
                for (int i = 3; i < args.Length; i++)
                {
                    if (args[i] == "--patch" && i + 1 < args.Length) patch = args[++i];
                    else nom = args[i];
                }
                bool originale, deja;
                RegionRom region = Reconnaitre(m, Analyser(rom), out originale, out deja);
                log.AppendLine("region=" + (region == null ? "aucune" : region.Id) + " originale=" + originale + " deja_extended=" + deja);
                string fichier = NomSortie(nom, region != null ? region.Sortie : "DQ9_Extended.nds");
                if (fichier == null) log.AppendLine("erreur=" + Textes.Get("err_nom"));
                else if (patch == null && (region == null || !originale)) log.AppendLine("erreur=" + Textes.Get("err_rom_ko"));
                else
                {
                    string sortie = Path.Combine(dossier, fichier);
                    object r = Executer(m, rom, region, patch, sortie, delegate(int pc, string msg) { });
                    if (r is string) log.AppendLine("erreur=" + r);
                    else { log.AppendLine("ecrit=" + sortie + " officiel=" + r + " sha256=" + Analyser(sortie)[1]); code = 0; }
                }
            }
            catch (Exception ex) { log.AppendLine("exception=" + ex.GetType().Name + " " + ex.Message); }
            File.AppendAllText(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "resultat_test.txt"), log.ToString(), Encoding.UTF8);
            return code;
        }
    }
}
