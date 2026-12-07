/* Applique le patch dans un fil séparé, pour que la page reste fluide. Tout se passe dans le navigateur. */
importScripts('lib/BinFile.js', 'lib/RomPatcher.format.vcdiff.js');
onmessage = function (e) {
	try {
		var sortie = new VCDIFF(new BinFile(e.data.patch)).apply(new BinFile(e.data.rom), true);
		var buf = sortie._u8array.buffer;
		postMessage({ ok: true, rom: buf }, [buf]);
	} catch (err) {
		postMessage({ ok: false, message: String(err && err.message || err) });
	}
};
