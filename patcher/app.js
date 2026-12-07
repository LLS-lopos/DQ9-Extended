/* Patcher en ligne de Dragon Quest IX Extended.
 * Tout se passe dans le navigateur : la ROM et le patch ne sont jamais envoyés sur Internet.
 * Les réglages (versions, empreintes, patchs) sont dans manifest.json, commun avec l'installateur Windows.
 */
(function () {
	'use strict';

	var TEXTES = {
		sous_titre: ['Version {0} · installateur gratuit dans le navigateur', 'Version {0} · free installer in your browser', 'バージョン {0} · ブラウザで使える無料インストーラー'],
		etape1: ['1. Ta ROM originale de Dragon Quest IX', '1. Your original Dragon Quest IX ROM', '1. ドラゴンクエストIXの元のROM'],
		parcourir: ['Parcourir…', 'Browse…', '参照…'],
		etape2: ['2. Patch', '2. Patch', '2. パッチ'],
		patch_attente: ['Choisis d\'abord ta ROM : le bon patch sera choisi automatiquement.', 'Choose your ROM first: the right patch will be picked automatically.', '先にROMを選んでください。正しいパッチが自動で選ばれます。'],
		patch_auto: ['Patch choisi automatiquement : {0}', 'Patch picked automatically: {0}', '自動で選んだパッチ：{0}'],
		patch_manuel: ['Utiliser un autre fichier xdelta', 'Use another xdelta file', '別のxdeltaファイルを使う'],
		etape3: ['3. Nom de ta sauvegarde (facultatif)', '3. Your save file name (optional)', '3. セーブデータの名前（任意）'],
		aide3: ['Ta sauvegarde s\'appelle Damso.sav ? Écris Damso : la ROM s\'appellera Damso.nds et ton émulateur retrouvera ta partie.', 'Your save is called Damso.sav? Type Damso: the ROM will be named Damso.nds and your emulator will find your game.', 'セーブが Damso.sav なら「Damso」と入力。ROMは Damso.nds になり、エミュレーターがセーブを見つけます。'],
		fichier_cree: ['Fichier qui sera créé : {0}', 'File that will be created: {0}', '作成されるファイル：{0}'],
		convertir: ['Convertir', 'Convert', '変換'],
		verif_rom: ['Vérification de la ROM…', 'Checking the ROM…', 'ROMを確認中…'],
		rom_ok: ['ROM {0} reconnue : compatible ✔ — {1}', '{0} ROM recognised: compatible ✔ — {1}', '{0}のROMを確認しました：対応しています ✔ — {1}'],
		rom_inconnue: ['Ce fichier n\'est pas une ROM de Dragon Quest IX reconnue.', 'This file is not a recognised Dragon Quest IX ROM.', 'このファイルは対応しているドラゴンクエストIXのROMではありません。'],
		rom_differente: ['ROM {0} détectée, mais ce n\'est pas la ROM originale attendue (ROM modifiée, déjà patchée ou copie différente). Utilise une copie originale non modifiée.', '{0} ROM detected, but it is not the expected original ROM (modified, already patched or a different copy). Use an unmodified original copy.', '{0}のROMですが、必要な元のROMと一致しません（改造済み・パッチ済み・別のコピー）。改造していない元のROMを使ってください。'],
		rom_deja: ['Cette ROM est déjà Dragon Quest IX Extended v{0}. Choisis ta ROM originale.', 'This ROM is already Dragon Quest IX Extended v{0}. Choose your original ROM.', 'このROMはすでに Dragon Quest IX Extended v{0} です。元のROMを選んでください。'],
		region_USA: ['USA (anglais, français, espagnol)', 'USA (English, French, Spanish)', '北米版（英語・フランス語・スペイン語）'],
		region_EUR: ['Europe (anglais, français, allemand, espagnol, italien)', 'Europe (English, French, German, Spanish, Italian)', '欧州版（英語・フランス語・ドイツ語・スペイン語・イタリア語）'],
		region_JAP: ['Japon (japonais)', 'Japan (Japanese)', '日本版（日本語）'],
		nom_USA: ['USA', 'USA', '北米版'],
		nom_EUR: ['européenne', 'European', '欧州版'],
		nom_JAP: ['japonaise', 'Japanese', '日本版'],
		err_rom: ['Choisis d\'abord ta ROM originale.', 'Choose your original ROM first.', '先に元のROMを選んでください。'],
		err_rom_ko: ['Cette ROM ne peut pas recevoir le patch automatique. Choisis une ROM originale non modifiée.', 'This ROM can\'t take the automatic patch. Choose an unmodified original ROM.', 'このROMには自動パッチを当てられません。改造していない元のROMを選んでください。'],
		err_patch: ['Choisis un fichier xdelta.', 'Choose an xdelta file.', 'xdeltaファイルを選んでください。'],
		err_mauvais_patch: ['Ce patch officiel est prévu pour la ROM originale {0}. Il ne correspond pas à cette ROM.', 'This official patch is made for the original {0} ROM. It doesn\'t match this ROM.', 'この公式パッチは{0}の元のROM用です。このROMには使えません。'],
		err_nom: ['Ce nom contient un caractère interdit : \\ / : * ? " < > |', 'This name contains a forbidden character: \\ / : * ? " < > |', '名前に使えない文字があります：\\ / : * ? " < > |'],
		err_telechargement: ['Le patch n\'a pas pu être téléchargé. Vérifie ta connexion et réessaie.', 'The patch could not be downloaded. Check your connection and try again.', 'パッチをダウンロードできませんでした。接続を確認してもう一度お試しください。'],
		err_patch_abime: ['Le patch téléchargé est abîmé. Recharge la page et réessaie.', 'The downloaded patch is damaged. Reload the page and try again.', 'ダウンロードしたパッチが壊れています。ページを再読み込みしてもう一度お試しください。'],
		err_application: ['Le patch n\'a pas pu être appliqué : {0}', 'The patch could not be applied: {0}', 'パッチを適用できませんでした：{0}'],
		err_resultat: ['Le résultat ne correspond pas à la version officielle. Rien n\'a été téléchargé.', 'The result doesn\'t match the official release. Nothing was downloaded.', '結果が公式版と一致しません。何もダウンロードしていません。'],
		err_memoire: ['Ton navigateur n\'a pas assez de mémoire pour une ROM de 256 Mo. Ferme d\'autres onglets, ou utilise un ordinateur ou l\'installateur Windows.', 'Your browser doesn\'t have enough memory for a 256 MB ROM. Close other tabs, or use a computer or the Windows installer.', '256MBのROMを処理するメモリが足りません。ほかのタブを閉じるか、パソコンまたはWindows版インストーラーをお使いください。'],
		err_navigateur: ['Ton navigateur est trop ancien pour vérifier les fichiers. Mets-le à jour ou utilise un autre navigateur.', 'Your browser is too old to check the files. Update it or use another browser.', 'ブラウザが古いためファイルを確認できません。更新するか別のブラウザをお使いください。'],
		lecture: ['Lecture de la ROM…', 'Reading the ROM…', 'ROMを読み込み中…'],
		telechargement: ['Téléchargement du patch… {0} %', 'Downloading the patch… {0} %', 'パッチをダウンロード中… {0} %'],
		application: ['Application du patch… (environ 10 à 60 secondes)', 'Applying the patch… (about 10 to 60 seconds)', 'パッチを適用中…（10〜60秒ほど）'],
		verif_resultat: ['Vérification du résultat…', 'Checking the result…', '結果を確認中…'],
		succes: ['Terminé ! Empreinte vérifiée : identique à la version officielle. Le téléchargement de {0} a commencé.', 'Done! Checksum verified: identical to the official release. {0} is downloading.', '完了しました！チェックサム確認済み：公式版と同じです。{0} のダウンロードを開始しました。'],
		succes_libre: ['Terminé ! Le téléchargement de {0} a commencé. Ce résultat ne correspond à aucune version officielle connue (patch choisi à la main).', 'Done! {0} is downloading. This result doesn\'t match any known official release (manually chosen patch).', '完了しました！{0} のダウンロードを開始しました。手動で選んだパッチのため、公式版とは一致しません。'],
		telecharger: ['Télécharger {0} à nouveau', 'Download {0} again', '{0} をもう一度ダウンロード'],
		note_memoire: ['Il faut un navigateur récent (Chrome, Edge, Firefox ou Safari) et environ 1 Go de mémoire libre. Sur un vieux téléphone, la conversion peut échouer : utilise alors un ordinateur.', 'You need a recent browser (Chrome, Edge, Firefox or Safari) and about 1 GB of free memory. On an old phone the conversion may fail: use a computer instead.', '最新のブラウザ（Chrome・Edge・Firefox・Safari）と約1GBの空きメモリが必要です。古いスマートフォンでは失敗することがあります。その場合はパソコンをお使いください。'],
		pied: ['Projet communautaire gratuit et non officiel. Tout se passe dans ton navigateur : ta ROM et tes sauvegardes ne sont jamais envoyées sur Internet.', 'Free, unofficial community project. Everything happens in your browser: your ROM and saves are never sent online.', '無料・非公式のファンプロジェクトです。処理はすべてブラウザ内で行われ、ROMやセーブデータがインターネットに送られることはありません。'],
		lien_projet: ['Page du projet sur GitHub', 'Project page on GitHub', 'GitHubのプロジェクトページ']
	};
	var LANGUES = ['fr', 'en', 'ja'];
	var EXTENSIONS_SAUVEGARDE = ['.sav', '.dsv', '.nds', '.srm', '.dss', '.duc', '.bak', '.sv'];

	var langue = 'fr', manifeste = null;
	var rom = null, romNom = '', region = null, romOriginale = false, romDeja = false;
	var occupe = false, lienBlob = null;

	function t(cle) {
		var v = TEXTES[cle] ? TEXTES[cle][LANGUES.indexOf(langue)] : cle;
		for (var i = 1; i < arguments.length; i++) v = v.replace('{' + (i - 1) + '}', arguments[i]);
		return v;
	}
	function $(id) { return document.getElementById(id); }

	/* ---- cœur, sans interface ---- */

	function hex(buf) {
		return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
	}
	function sha256(buf) {
		if (!window.crypto || !crypto.subtle) return Promise.reject(new Error('navigateur'));
		return crypto.subtle.digest('SHA-256', buf).then(hex);
	}
	function codeJeu(buf) {
		return buf.byteLength < 16 ? '' : String.fromCharCode.apply(null, new Uint8Array(buf, 12, 4));
	}
	function reconnaitre(code, hash) {
		var r = { region: null, originale: false, deja: false };
		manifeste.regions.forEach(function (reg) {
			if (r.originale || r.deja) return;
			if (reg.code === code || reg.original_sha256 === hash || reg.final_sha256 === hash) {
				r.region = reg; r.originale = reg.original_sha256 === hash; r.deja = reg.final_sha256 === hash;
			}
		});
		return r;
	}
	function nomSortie(saisie, defaut) {
		var nom = (saisie || '').trim();
		if (!nom) return defaut;
		if (/[\\/:*?"<>|\u0000-\u001f]/.test(nom)) return null;
		var p = nom.lastIndexOf('.');
		if (p > 0 && EXTENSIONS_SAUVEGARDE.indexOf(nom.slice(p).toLowerCase()) >= 0) nom = nom.slice(0, p);
		nom = nom.replace(/[. ]+$/, '');
		return nom ? nom + '.nds' : null;
	}
	function telechargerPatch(chemin, progres) {
		return fetch(chemin, { cache: 'no-cache' }).then(function (rep) {
			if (!rep.ok) throw new Error('telechargement');
			var total = +rep.headers.get('Content-Length') || 0;
			if (!rep.body || !rep.body.getReader || !total) return rep.arrayBuffer();
			var lecteur = rep.body.getReader(), morceaux = [], recu = 0;
			function suite() {
				return lecteur.read().then(function (r) {
					if (r.done) {
						var out = new Uint8Array(recu), pos = 0;
						morceaux.forEach(function (m) { out.set(m, pos); pos += m.length; });
						return out.buffer;
					}
					morceaux.push(r.value); recu += r.value.length;
					progres(Math.min(100, Math.round(recu * 100 / total)));
					return suite();
				});
			}
			return suite();
		}, function () { throw new Error('telechargement'); });
	}
	function appliquer(romBuf, patchBuf) {
		return new Promise(function (ok, ko) {
			var w = new Worker('patcher/worker.js');
			w.onmessage = function (e) { w.terminate(); e.data.ok ? ok(e.data.rom) : ko(new Error(e.data.message)); };
			w.onerror = function (e) { w.terminate(); ko(new Error(e.message || 'memoire')); };
			w.postMessage({ rom: romBuf, patch: patchBuf }, [romBuf, patchBuf]);
		});
	}
	window.DQ9X = { sha256: sha256, codeJeu: codeJeu, reconnaitre: reconnaitre, nomSortie: nomSortie, telechargerPatch: telechargerPatch, appliquer: appliquer,
		charger: function (m) { manifeste = m; } };

	/* ---- interface ---- */

	function etat(id, texte, classe) { var e = $(id); e.textContent = texte; e.className = 'etat' + (classe ? ' ' + classe : ''); }
	function barre(pc, attente) { var b = $('barre'); b.className = attente ? 'attente' : ''; b.style.width = pc + '%'; }

	function traduire() {
		document.documentElement.lang = langue;
		Array.prototype.forEach.call(document.querySelectorAll('[data-t]'), function (e) {
			e.textContent = t(e.getAttribute('data-t'), manifeste ? manifeste.version : '');
		});
		Array.prototype.forEach.call(document.querySelectorAll('[data-langue]'), function (b) {
			b.className = b.getAttribute('data-langue') === langue ? 'actif' : '';
		});
		majRom(); majFichier();
	}
	function majRom() {
		if (!romNom) { etat('etat-rom', ''); $('patch-auto').textContent = t('patch_attente'); return; }
		if (!region) { etat('etat-rom', rom ? t('rom_inconnue') : t('verif_rom'), rom ? 'erreur' : ''); $('patch-auto').textContent = t('patch_attente'); return; }
		$('patch-auto').textContent = t('patch_auto', region.patch.split('/').pop());
		if (romOriginale) etat('etat-rom', t('rom_ok', t('nom_' + region.id), t('region_' + region.id)), 'ok');
		else if (romDeja) etat('etat-rom', t('rom_deja', manifeste.version), 'erreur');
		else etat('etat-rom', t('rom_differente', t('nom_' + region.id)), 'erreur');
	}
	function nomActuel() {
		return nomSortie($('nom').value, region ? region.sortie : 'DQ9_Extended_v' + (manifeste ? manifeste.version : '') + '.nds');
	}
	function majFichier() {
		var n = nomActuel(), e = $('fichier-cree');
		e.textContent = n ? t('fichier_cree', n) : t('err_nom');
		e.style.color = n ? '' : 'var(--rouge)';
	}
	function occuper(oui) {
		occupe = oui;
		['convertir', 'rom', 'patch', 'manuel', 'nom'].forEach(function (id) { $(id).disabled = oui; });
	}
	function erreur(texte) { barre(0); etat('etat', texte, 'erreur'); occuper(false); }

	function choisirRom() {
		var f = $('rom').files[0];
		if (!f) return;
		rom = null; region = null; romOriginale = romDeja = false; romNom = f.name;
		$('nom-rom').textContent = f.name;
		etat('etat-rom', t('verif_rom'));
		occuper(true);
		f.arrayBuffer().then(function (buf) {
			return sha256(buf).then(function (h) {
				var r = reconnaitre(codeJeu(buf), h);
				rom = buf; region = r.region; romOriginale = r.originale; romDeja = r.deja;
			});
		}).then(function () { occuper(false); majRom(); majFichier(); }, function (e) {
			occuper(false); rom = null; romNom = '';
			etat('etat-rom', e && e.message === 'navigateur' ? t('err_navigateur') : t('err_memoire'), 'erreur');
		});
	}

	function convertir() {
		if (occupe) return;
		var manuel = $('manuel').checked, fichierPatch = $('patch').files[0], nom = nomActuel();
		$('telecharger').hidden = true;
		if (!rom) return erreur(t('err_rom'));
		if (manuel && !fichierPatch) return erreur(t('err_patch'));
		if (!manuel && (!region || !romOriginale)) return erreur(t('err_rom_ko'));
		if (!nom) return erreur(t('err_nom'));
		occuper(true);
		etat('etat', t('lecture')); barre(5);
		var romCopie = rom.slice(0);   // la ROM choisie reste intacte en mémoire pour une autre conversion
		var patchPret = manuel
			? fichierPatch.arrayBuffer().then(function (p) {
				return Promise.all([sha256(p), sha256(romCopie)]).then(function (h) {
					manifeste.regions.forEach(function (reg) {
						if (reg.patch_sha256 === h[0] && reg.original_sha256 !== h[1]) throw new Error('mauvais:' + reg.id);
					});
					return p;
				});
			})
			: telechargerPatch(region.patch, function (pc) { etat('etat', t('telechargement', pc)); barre(5 + pc * 0.25); })
				.then(function (p) {
					return sha256(p).then(function (h) { if (h !== region.patch_sha256) throw new Error('abime'); return p; });
				});
		patchPret.then(function (p) {
			etat('etat', t('application')); barre(35, true);
			return appliquer(romCopie, p);
		}).then(function (sortie) {
			etat('etat', t('verif_resultat')); barre(90);
			return sha256(sortie).then(function (h) {
				var officiel = manifeste.regions.some(function (reg) { return reg.final_sha256 === h; });
				if (!manuel && h !== region.final_sha256) throw new Error('resultat');
				if (lienBlob) URL.revokeObjectURL(lienBlob);
				lienBlob = URL.createObjectURL(new Blob([sortie], { type: 'application/octet-stream' }));
				var a = $('telecharger');
				a.href = lienBlob; a.download = nom; a.textContent = t('telecharger', nom); a.hidden = false;
				a.click();
				barre(100);
				etat('etat', t(officiel ? 'succes' : 'succes_libre', nom), 'ok');
				occuper(false);
			});
		}).catch(function (e) {
			var m = String(e && e.message || e);
			if (m === 'telechargement') erreur(t('err_telechargement'));
			else if (m === 'abime') erreur(t('err_patch_abime'));
			else if (m === 'resultat') erreur(t('err_resultat'));
			else if (m === 'navigateur') erreur(t('err_navigateur'));
			else if (m.indexOf('mauvais:') === 0) erreur(t('err_mauvais_patch', t('region_' + m.slice(8))));
			else if (/memory|mémoire|memoire|allocation|Array buffer/i.test(m)) erreur(t('err_memoire'));
			else erreur(t('err_application', m));
		});
	}

	function demarrer() {
		if (!$('convertir')) return;   // page sans interface (contrôle automatique)
		var nav = (navigator.language || 'fr').slice(0, 2);
		langue = LANGUES.indexOf(nav) >= 0 ? nav : 'en';
		Array.prototype.forEach.call(document.querySelectorAll('[data-langue]'), function (b) {
			b.onclick = function () { langue = b.getAttribute('data-langue'); traduire(); };
		});
		$('rom').onchange = choisirRom;
		$('patch').onchange = function () { $('nom-patch').textContent = this.files[0] ? this.files[0].name : ''; };
		$('manuel').onchange = function () { $('bloc-patch').hidden = !this.checked; };
		$('nom').oninput = majFichier;
		$('convertir').onclick = convertir;
		occuper(true);
		fetch('patcher/manifest.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (m) {
			manifeste = m; occuper(false); traduire();
		}, function () { traduire(); etat('etat', t('err_telechargement'), 'erreur'); });
		traduire();
	}
	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer); else demarrer();
})();
