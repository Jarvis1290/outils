// Langues de l'app. Le texte français sert de clé ; {x} = valeur insérée. Choix gardé sur chaque téléphone.
const TH = {
  // Page
  "Suivi des médicaments": "บันทึกการให้ยา",
  "Médicaments": "ยา",
  "Heures au plus tôt, si chaque dose est prise à l'heure prévue.": "เวลาเร็วที่สุดที่ให้ยาได้ ถ้าให้ยาทุกครั้งตรงเวลา",
  "Température": "อุณหภูมิ",
  "Annuler la dernière mesure": "ยกเลิกการวัดครั้งล่าสุด",
  "Noter à une autre heure": "บันทึกเวลาอื่น",
  "Température et prises": "อุณหภูมิและการให้ยา",
  "Moyennes": "ค่าเฉลี่ย",
  "Historique": "ประวัติ",
  "Partage": "แชร์ข้อมูล",
  "Se connecter avec Google": "เข้าสู่ระบบด้วย Google",
  "Échanger les couleurs": "สลับสี",
  "Se déconnecter": "ออกจากระบบ",
  "Sauvegarde": "สำรองข้อมูล",
  "Sauvegarder": "สำรองข้อมูล",
  "Restaurer": "กู้คืนข้อมูล",
  "Exporter en CSV": "ส่งออกเป็น CSV",
  "Effacer l'historique": "ลบประวัติทั้งหมด",
  "Version": "เวอร์ชัน",
  // Fenêtres
  "Date et heure": "วันที่และเวลา",
  "Température (°C)": "อุณหภูมิ (°C)",
  "Annuler": "ยกเลิก",
  "Enregistrer": "บันทึก",
  "Modifier le médicament": "แก้ไขข้อมูลยา",
  "Nom": "ชื่อยา",
  "Dose (texte libre, ex. 500 mg, 5 ml, 1 comprimé)": "ขนาดยา (เช่น 500 mg, 5 ml, 1 เม็ด)",
  "Écart minimum (heures)": "เว้นอย่างน้อย (ชั่วโมง)",
  "Maximum par 24 h": "สูงสุดใน 24 ชม. (ครั้ง)",
  "Les prises déjà notées ne changent pas. Seule la prochaine heure est recalculée.": "รายการที่บันทึกไว้แล้วจะไม่เปลี่ยน แอปจะคำนวณเฉพาะเวลาให้ยาครั้งต่อไปใหม่",
  "{m} : heure de la prise": "{m}: เวลาที่ให้ยา",
  "Température à une autre heure": "บันทึกอุณหภูมิเวลาอื่น",
  "Changer l'heure": "เปลี่ยนเวลา",
  "Modifier la mesure": "แก้ไขอุณหภูมิ",
  // Médicaments
  "Modifier": "แก้ไข",
  "Modifier {m}": "แก้ไข {m}",
  "Supprimer": "ลบ",
  "À donner": "ให้ยาได้แล้ว",
  "Prochaine dose": "ให้ยาครั้งต่อไป",
  "Prochaine dose demain": "ให้ยาครั้งต่อไป พรุ่งนี้",
  "Maintenant": "ตอนนี้",
  "maintenant": "ตอนนี้",
  "Libre": "ให้ได้เลย",
  "demain": "พรุ่งนี้",
  "Dernière à {h}": "ครั้งล่าสุด {h}",
  "Aucune prise": "ยังไม่ได้ให้ยา",
  "{n} sur {max} en 24 h": "{n} จาก {max} ครั้ง ใน 24 ชม.",
  "Prochaines 24 h": "24 ชั่วโมงข้างหน้า",
  "Aucune dose possible": "ยังให้ยาไม่ได้",
  "Pris": "ให้ยาแล้ว",
  "Pris quand même": "บันทึกก่อนเวลา",
  "Autre heure": "เวลาอื่น",
  "{m} : prochaine prise prévue à {h}.\nNoter quand même ?": "{m}: ยังไม่ถึงเวลา ให้ยาครั้งต่อไปได้เวลา {h}\nให้ยาไปแล้วและต้องการบันทึกใช่ไหม?",
  "Déjà noté": "บันทึกไว้แล้ว",
  "{m} noté à {h}": "บันทึก {m} เวลา {h} แล้ว",
  "{v} °C noté": "บันทึก {v} °C แล้ว",
  "{v} °C noté ({h})": "บันทึก {v} °C ({h}) แล้ว",
  "Température entre 35 et 42 °C, svp.": "กรุณาใส่อุณหภูมิระหว่าง 35 ถึง 42 °C",
  "Il faut un nom, un écart et un maximum valides.": "กรุณาใส่ชื่อยา ระยะห่าง และจำนวนสูงสุดให้ถูกต้อง",
  "{m} enregistré": "บันทึก {m} แล้ว",
  "Aucune mesure": "ยังไม่ได้วัด",
  // Graphique
  "Auto": "ออโต้", "6 h": "6 ชม.", "12 h": "12 ชม.", "24 h": "24 ชม.", "3 j": "3 วัน", "7 j": "7 วัน", "Tout": "ทั้งหมด",
  "Pas encore de mesure ni de prise sur cette période": "ยังไม่มีข้อมูลในช่วงเวลานี้",
  "Moyenne entre prises": "ค่าเฉลี่ยระหว่างการให้ยา",
  "Tendance": "แนวโน้ม",
  "Tendance stable": "แนวโน้มคงที่",
  "Tendance en baisse": "แนวโน้มลดลง",
  "Tendance en hausse": "แนวโน้มสูงขึ้น",
  "{d} °C sur la période ({p}), environ {r} °C par heure.": "{d} °C ในช่วงนี้ ({p}) ประมาณ {r} °C ต่อชั่วโมง",
  "Après chaque prise (moyenne avant → après)": "หลังให้ยาแต่ละครั้ง (ค่าเฉลี่ยก่อน → หลัง)",
  "Il faut des mesures avant et après une prise pour voir l'effet.": "ต้องวัดอุณหภูมิก่อนและหลังให้ยา จึงจะเห็นผลของยา",
  "Courbe de température et prises de médicaments": "กราฟอุณหภูมิและการให้ยา",
  "Moyenne {v} °C": "ค่าเฉลี่ย {v} °C",
  "{m} à {h}": "{m} เวลา {h}",
  // Historique
  "Rien de noté pour l'instant": "ยังไม่มีรายการ",
  "Aujourd'hui": "วันนี้",
  "{n} prise": "ให้ยา {n} ครั้ง", "{n} prises": "ให้ยา {n} ครั้ง",
  "{n} mesure": "วัดไข้ {n} ครั้ง", "{n} mesures": "วัดไข้ {n} ครั้ง",
  "par {p}": "โดย {p}",
  "Nouveau": "ใหม่",
  "Supprimer cette ligne ({h}) ?": "ลบรายการนี้ ({h}) ใช่ไหม?",
  "Annuler la mesure {v} °C de {h} ?": "ยกเลิกอุณหภูมิ {v} °C เวลา {h} ใช่ไหม?",
  // Sauvegarde
  "{n} entrée gardée sur ce téléphone.": "มี {n} รายการในโทรศัพท์เครื่องนี้", "{n} entrées gardées sur ce téléphone.": "มี {n} รายการในโทรศัพท์เครื่องนี้",
  "{n} entrée gardée sur ce téléphone et dans le partage.": "มี {n} รายการในโทรศัพท์เครื่องนี้และในข้อมูลที่แชร์", "{n} entrées gardées sur ce téléphone et dans le partage.": "มี {n} รายการในโทรศัพท์เครื่องนี้และในข้อมูลที่แชร์",
  "Jamais sauvegardé.": "ยังไม่เคยสำรองข้อมูล",
  "Dernière sauvegarde il y a {n} jours.": "สำรองข้อมูลครั้งล่าสุด {n} วันก่อน",
  "Dernière sauvegarde : aujourd'hui.": "สำรองข้อมูลครั้งล่าสุด: วันนี้",
  "Dernière sauvegarde : il y a {n} j.": "สำรองข้อมูลครั้งล่าสุด: {n} วันก่อน",
  "« Sauvegarder » crée un fichier à garder dans Drive, par mail, etc.": "ปุ่ม “สำรองข้อมูล” จะสร้างไฟล์ให้เก็บไว้ใน Drive อีเมล ฯลฯ",
  "Sauvegarde créée": "สำรองข้อมูลแล้ว",
  "Cette sauvegarde contient aussi les réglages des médicaments (noms, doses, règles).\nLes reprendre ?": "ไฟล์นี้มีข้อมูลยาด้วย (ชื่อ ขนาด และเวลา)\nต้องการใช้ข้อมูลยานี้ไหม?",
  "{n} entrée restaurée": "กู้คืนแล้ว {n} รายการ", "{n} entrées restaurées": "กู้คืนแล้ว {n} รายการ",
  "Ce fichier n'est pas une sauvegarde de cette app.": "ไฟล์นี้ไม่ใช่ไฟล์สำรองข้อมูลของแอปนี้",
  "Effacer tout l'historique, sur TOUS les téléphones partagés ?\nPense à sauvegarder avant.": "ลบประวัติทั้งหมดในโทรศัพท์ทุกเครื่องที่แชร์กันใช่ไหม?\nควรสำรองข้อมูลก่อน",
  "Effacer tout l'historique de ce téléphone ?\nPense à sauvegarder avant.": "ลบประวัติทั้งหมดในโทรศัพท์เครื่องนี้ใช่ไหม?\nควรสำรองข้อมูลก่อน",
  "Vraiment tout effacer ?": "แน่ใจไหมว่าจะลบทั้งหมด?",
  "Historique effacé, réglages des médicaments gardés": "ลบประวัติแล้ว ข้อมูลยายังอยู่",
  // Partage
  "Connexion…": "กำลังเชื่อมต่อ…",
  "Connecte-toi pour voir les mêmes prises et températures sur les deux téléphones.": "เข้าสู่ระบบเพื่อให้โทรศัพท์ทั้งสองเครื่องเห็นข้อมูลเดียวกัน",
  "Hors ligne.": "ออฟไลน์",
  "Hors ligne : {n} changement à envoyer.": "ออฟไลน์: รอส่ง {n} รายการ", "Hors ligne : {n} changements à envoyer.": "ออฟไลน์: รอส่ง {n} รายการ",
  "Envoi en cours…": "กำลังส่งข้อมูล…",
  "À jour sur les téléphones connectés.": "ข้อมูลเป็นปัจจุบันแล้ว ทุกเครื่องเห็นเหมือนกัน",
  "Ce compte n'a pas accès au partage.": "บัญชีนี้ไม่มีสิทธิ์ดูข้อมูลที่แชร์",
  "Le partage ne répond pas. Tes données restent sur ce téléphone.": "เชื่อมต่อการแชร์ไม่ได้ ข้อมูลยังอยู่ในโทรศัพท์เครื่องนี้",
  "Il faut internet pour se connecter": "ต้องต่ออินเทอร์เน็ตเพื่อเข้าสู่ระบบ",
  "Il faut internet pour changer les couleurs": "ต้องต่ออินเทอร์เน็ตเพื่อเปลี่ยนสี",
  "Le téléphone a bloqué la fenêtre de connexion. Autorise-la puis réessaie.": "โทรศัพท์บล็อกหน้าต่างเข้าสู่ระบบ กรุณาอนุญาตแล้วลองใหม่",
  "La connexion n'a pas marché. Réessaie.": "เข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่",
  "Déconnecter ce téléphone du partage ?\nL'historique reste sur ce téléphone, mais ne sera plus mis à jour.": "ออกจากการแชร์ในโทรศัพท์เครื่องนี้ใช่ไหม?\nประวัติยังอยู่ในเครื่อง แต่จะไม่อัปเดตอีก",
  "(toi)": "(คุณ)",
  "Connecté": "เชื่อมต่ออยู่",
  "Connecté, app ouverte maintenant": "เชื่อมต่ออยู่ กำลังเปิดแอป",
  "Connecté, vu {q}": "เชื่อมต่ออยู่ ใช้ล่าสุด{q}",
  "Hors ligne": "ออฟไลน์",
  "Déconnecté du partage": "ออกจากการแชร์แล้ว",
  "Personne d'autre ne s'est encore connecté.": "ยังไม่มีคนอื่นเข้าสู่ระบบ",
  "à l'instant": "เมื่อสักครู่", "aujourd'hui à {h}": "วันนี้ {h}", "hier à {h}": "เมื่อวาน {h}", "le {j} à {h}": "{j} {h}",
  "a noté {q}": "บันทึก {q}", "a modifié {q}": "แก้ไข {q}", "a supprimé {q}": "ลบ {q}", "a fait {n} changements": "เปลี่ยนแปลง {n} รายการ",
  "{v} °C de {h}": "{v} °C เวลา {h}", "{m} de {h}": "{m} เวลา {h}", "une prise": "การให้ยา", "les réglages des médicaments": "ข้อมูลยา",
  "{n} nouveauté reçue": "มีข้อมูลใหม่ {n} รายการ", "{n} nouveautés reçues": "มีข้อมูลใหม่ {n} รายการ",
  "Les {n} lignes sans nom sont à moi": "{n} รายการที่ไม่มีชื่อเป็นของฉัน", "La ligne sans nom est à moi": "รายการที่ไม่มีชื่อเป็นของฉัน",
  "Mettre ton nom ({p}) et ta couleur sur les lignes sans nom ({n}) ?": "ใส่ชื่อคุณ ({p}) และสีของคุณในรายการที่ไม่มีชื่อ ({n}) ใช่ไหม?",
  "C'est à ton nom": "ใส่ชื่อคุณแล้ว",
};
const LANG_KEY = "suivi-medicaments-langue";
let LANG = localStorage.getItem(LANG_KEY) || (/^th/i.test(navigator.language) ? "th" : "fr");
const t = (fr, v = {}) => (LANG === "th" ? TH[fr] ?? fr : fr).replace(/\{(\w+)\}/g, (all, k) => k in v ? v[k] : all);
const tn = (n, one, many, v) => t(n > 1 ? many : one, { n, ...v });   // singulier / pluriel
const locale = () => LANG === "th" ? "th-TH" : "fr-CH";
const inFrench = f => { const old = LANG; LANG = "fr"; try { return f(); } finally { LANG = old; } };

// Textes fixes de la page : on retient l'original français une seule fois.
const fixedTexts = [];
{ const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) {
    const node = n, raw = n.data, k = raw.trim();
    if (k in TH) fixedTexts.push(() => { node.data = raw.replace(k, () => t(k)); });
  }
  document.querySelectorAll("[aria-label]").forEach(e => { const k = e.getAttribute("aria-label"); if (k in TH) fixedTexts.push(() => e.setAttribute("aria-label", t(k))); }); }
function applyLang() {
  document.documentElement.lang = LANG; document.title = t("Suivi des médicaments"); fixedTexts.forEach(f => f());
  const b = document.getElementById("langBtn"); b.textContent = LANG === "th" ? "Français" : "ไทย"; b.lang = LANG === "th" ? "fr" : "th";
  b.setAttribute("aria-label", LANG === "th" ? "Passer en français" : "เปลี่ยนเป็นภาษาไทย");
}
