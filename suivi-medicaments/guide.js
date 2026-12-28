// Mode d'emploi. Un chapitre : [dessin, titre, résumé, parties]. Une partie : [titre, blocs…].
// Un bloc : "texte", { pas: [étapes numérotées] } ou { mots: ["mot | explication"] }.
// Dessins dans le texte : {vert:…} et {orange:…} = la case de couleur, [[…]] = bouton noir, [_…_] = bouton clair.
const GUIDE = {
  fr: [
    ["book", "Découvrir l'app", "À quoi elle sert, ce qu'on voit à l'écran", [
      ["À quoi sert l'app ?", "Elle retient à ta place les médicaments donnés et les températures. Elle calcule aussi l'heure de la prochaine dose.", "Tu as seulement deux choses à faire : noter chaque dose donnée, et noter chaque température mesurée."],
      ["Ce qu'on voit, de haut en bas", { mots: ["Tout en haut | La dernière dose et la dernière température notées.", "Les médicaments | Une case de couleur par groupe, avec l'heure de la prochaine dose.", "Température | Les cases de couleur pour noter une température.", "Graphique | La courbe de la température.", "Historique | La liste de tout ce qui a été noté.", "La barre, tout en bas | « Paramètres » : le partage, les fiches, la sauvegarde, la police et la taille. « Mode d'emploi » : cette fenêtre."] }],
      ["Ouvrir et fermer", { mots: ["Une partie de la page | Touche son titre pour l'ouvrir. Touche-le encore pour la fermer.", "Une fenêtre comme celle-ci | Touche à côté de la fenêtre, ou la croix en haut à droite.", "Tout seul | Les médicaments et les paramètres se ferment après 5 minutes sans y toucher. Rien n'est perdu."] }],
      ["Mettre l'app sur l'écran d'accueil", { mots: ["iPhone | Ouvre l'app dans Safari. Touche le carré avec la flèche vers le haut, puis « Sur l'écran d'accueil ».", "Android | Ouvre l'app dans Chrome. Touche les trois points en haut, puis « Ajouter à l'écran d'accueil »."] }]]],
    ["pill", "Donner un médicament", "Regarder la couleur, donner, noter", [
      ["1. Regarde la couleur", { mots: ["{vert:Maintenant} | Vert : une dose est possible maintenant.", "{orange:16h30} | Orange : attends jusqu'à l'heure écrite. À côté, « dans 4 h » dit combien de temps il reste."] }],
      ["2. Donne, puis note", { pas: ["Touche la case de couleur du médicament. Elle s'ouvre.", "Donne le médicament à l'enfant.", "Cherche le nom écrit sur la boîte. Touche le nom souligné si tu veux voir la photo de la boîte.", "À droite de ce nom, touche [[Donné]]. C'est noté, avec l'heure de maintenant."] }, "La case devient orange et montre l'heure de la prochaine dose. Tu n'as rien à calculer."],
      ["La dose a été donnée plus tôt", { pas: ["Ouvre le médicament.", "Tout en bas, touche « Noter une dose à une autre heure ».", "Choisis la date, l'heure et le médicament donné.", "Touche [[Enregistrer]]."] }],
      ["Le bouton dit « Trop tôt »", "L'heure n'est pas encore arrivée. Si tu touches quand même, l'app te demande de confirmer. Ne confirme que si la dose a vraiment été donnée."],
      ["Je me suis trompé", "Tout de suite après, touche [_Annuler_] en bas de l'écran. Il reste 10 secondes. Plus tard, supprime la ligne dans l'historique : voir le chapitre 7."]]],
    ["warn", "Comprendre les heures et les alertes", "Calcul des heures, triangles ⚠️, surdose", [
      ["Comment l'heure est calculée", { mots: ["Paracétamol | Dernière dose + 6 heures. Au maximum 4 doses en 24 heures.", "Anti-inflammatoire | Dernière dose + 8 heures. Au maximum 3 doses en 24 heures."] }, "Exemple : Dafalgan donné à 10h00. Prochaine dose de paracétamol : 16h00.", "Ce sont les réglages de départ. Les heures suivent toujours ce qui est écrit dans les fiches."],
      ["Ponstan et Algifor vont ensemble", "Ce sont deux anti-inflammatoires. Après l'un, il faut attendre aussi pour l'autre. L'app les compte ensemble."],
      ["Les 4 prochaines prises", "Quand un médicament est ouvert, tu vois les 4 heures suivantes. Elles supposent que chaque dose est donnée à l'heure prévue."],
      ["Le triangle ⚠️", "À cette heure, l'enfant aurait reçu une dose de plus que le maximum en 24 heures.", { pas: ["Touche le triangle.", "Lis l'explication : elle montre les doses déjà données.", "Attends l'heure conseillée si c'est possible."] }],
      ["« 5e dose / 24 h » ou « 4e dose / 24 h »", "C'est la dose en plus : la 5e de paracétamol ou la 4e d'anti-inflammatoire. Le médecin tolère une seule dose de plus en 24 heures, jamais deux. Après elle, espace beaucoup plus les doses suivantes.", "À 30 minutes près, l'app n'affiche pas cette alerte."],
      ["⚠️ Attention surdose", "Il y a plus de doses notées que le maximum.", { pas: ["Ne donne plus ce médicament.", "Regarde l'historique : une dose a peut-être été notée deux fois. Si oui, supprime la ligne en trop.", "Si les doses ont vraiment été données, appelle le 145 (Tox Info Suisse, jour et nuit)."] }]]],
    ["thermo", "Noter une température", "Deux touchers et c'est noté", [
      ["La température de maintenant", { pas: ["Dans « Température », touche le degré sur la barre de couleur. Par exemple 38°.", "Dessous, touche la case exacte. Par exemple 38,4.", "C'est noté tout de suite, avec l'heure de maintenant."] }],
      ["Autre cas : touche « Autre heure »", { mots: ["Quand ? | La mesure date de plus tôt, ou elle est en dessous de 37 °C, ou de 41 °C et plus.", "Comment ? | Choisis la date et l'heure, écris la température, puis touche [[Enregistrer]]."] }],
      ["Je me suis trompé", "Touche la petite flèche qui revient en arrière, à côté de la dernière mesure. Elle est effacée."],
      ["Des paillettes ?", "Elles apparaissent quand tu notes une température entre 36,5 et 37,5 °C. C'est juste pour le plaisir."]]],
    ["pause", "Arrêter ou reprendre un médicament", "Quand on ne le donne plus", [
      ["Arrêter", { pas: ["Touche la case de couleur pour ouvrir le médicament.", "Coche la petite case en haut à droite.", "Confirme. L'app écrit le jour et l'heure de l'arrêt, et ne calcule plus d'heure pour lui."] }],
      ["« Arrêt » ou « Stand-by » ?", { mots: ["Arrêt | Pour l'administrateur, la personne qui gère l'app. Lui seul peut l'enlever.", "Stand-by | Pour les autres personnes. C'est une pause, et tout le monde peut l'enlever."] }],
      ["Reprendre", { pas: ["Touche la petite flèche du médicament arrêté.", "Décoche la case en haut à droite.", "Confirme. Les heures reviennent."] }]]],
    ["chart", "Lire le graphique", "La courbe, les doses, les traits", [
      ["La courbe", "Chaque point rond est une température. Plus le point est haut, plus elle est haute. Vert : basse. Rouge : haute."],
      ["Choisir la durée", "Fais glisser la roulette avec le doigt, vers la gauche ou la droite. La durée choisie est au milieu, en grand : de 30 minutes à tout l'historique."],
      ["Les doses", { mots: ["Où ? | Juste sous la courbe, à l'heure où elles ont été données.", "Pilule | Une dose de paracétamol.", "Extincteur | Une dose d'anti-inflammatoire.", "×3 | Trois doses proches l'une de l'autre.", "Partie grise, « à venir » | La prochaine prise de chaque médicament, en tirets. Elle s'affiche jusqu'à 2 jours."] }, "Touche un de ces dessins pour voir le nom du médicament. Touche ailleurs pour le fermer."],
      ["Les deux cases à cocher", { mots: ["Traits | Montre la moyenne sur 24 heures, de 18 h à 18 h (trait fin), et la tendance (points ronds). La tendance dit si la température monte ou descend.", "Texte | Montre ou cache les chiffres."] }]]],
    ["clock", "Retrouver ou corriger", "L'historique, ligne par ligne", [
      ["Trouver une ligne", { mots: ["Un autre jour | Touche la date pour ouvrir ou fermer ce jour.", "La roulette | Choisis tout, les médicaments, un seul groupe, ou les températures.", "La petite roulette | Avec « Température », choisis un chiffre. ▲ garde ce qui est au-dessus, ▼ ce qui est en dessous."] }],
      ["Corriger", { pas: ["Touche la ligne. Elle s'ouvre.", "Touche « Modifier ».", "Change l'heure, le médicament ou la température.", "Touche [[Enregistrer]]."] }],
      ["Supprimer", { pas: ["Touche la ligne. Elle s'ouvre.", "Touche « Supprimer », puis confirme."] }, "Avec le partage, la ligne disparaît sur tous les téléphones."],
      ["Ranger une maladie passée", { pas: ["En bas de l'historique, touche [_Regrouper des jours_].", "Donne un nom, par exemple « Grippe 2026 ».", "Coche les jours, puis touche [[Enregistrer]]."] }, "Ces jours ne comptent plus dans le graphique du moment. Pour les revoir, choisis la maladie juste au-dessus du graphique. Rien n'est effacé, et le calcul des doses ne change pas."],
      ["Réagir", "Avec le partage, « Réagir » envoie un petit dessin, par exemple pour dire « vu ». Ça ne change rien aux doses."]]],
    ["people", "Partager avec la famille", "Les mêmes notes sur tous les téléphones", [
      ["Se connecter", { pas: ["Tout en bas de la page, touche « Paramètres », puis « Partage ».", "Touche [[Se connecter avec Google]].", "Choisis ton compte Google."] }, "Seules les adresses autorisées par l'administrateur peuvent entrer. Si ça ne marche pas, demande-lui."],
      ["Ensuite, tout est automatique", "Ce que tu notes, corriges ou supprimes change aussi chez les autres. En haut de l'app, un point vert montre qui est connecté."],
      ["Changer mon nom, ma couleur, mon émoticône", { pas: ["Tout en bas de la page, touche « Paramètres », puis « Partage ».", "Touche ta fiche, celle avec ton nom. Les choix s'ouvrent.", "Fais ton choix."] }, "Dans l'historique, la couleur montre qui a noté la ligne."],
      ["« Hors ligne »", "Le téléphone n'a pas d'Internet. Tu peux continuer à noter : tout partira plus tard. Mais les doses données par les autres peuvent manquer.", "Demande-leur avant de donner un médicament."]]],
    ["gear", "Régler l'app", "Langue, police, taille", [
      ["Changer de langue", "Touche le drapeau, tout en haut à droite. L'app passe du français au thaï, ou du thaï au français."],
      ["Changer la police des titres", "Tout en bas de la page, touche « Paramètres », puis « Police ». Choisis Literata ou Bitter."],
      ["Agrandir ou réduire", "Tout en bas de la page, touche « Paramètres », puis « Taille ». Choisis la taille de l'app. « Auto » suit le réglage de ton téléphone."],
      ["Bon à savoir", "Ces choix changent seulement ton téléphone, pas celui des autres."]]],
    ["gear", "Fiches et sauvegarde", "Surtout pour l'administrateur", [
      ["Les fiches des médicaments", "Elles contiennent les noms, les doses, l'écart entre deux doses et le maximum en 24 heures. Avec le partage, seul l'administrateur peut les changer.", "Fais toujours vérifier ces chiffres par le pédiatre ou le pharmacien."],
      ["La sauvegarde automatique", "Avec le partage, l'app fait une copie chaque heure si quelque chose a changé. Après 3 jours, elle en garde une par jour, pendant 3 mois. Seul l'administrateur peut remettre une copie."],
      ["Les boutons", { mots: ["Sauvegarder | Crée un fichier à garder.", "Restaurer | Remet ce fichier dans l'app.", "Exporter en CSV | Crée un tableau, par exemple pour le médecin.", "Effacer l'historique | Efface toutes les notes. Réservé à l'administrateur."] }]]],
    ["warn", "Un problème ?", "Les questions les plus fréquentes", [
      ["Je ne vois plus le bouton « Donné »", "Le médicament est fermé. Touche sa case de couleur pour l'ouvrir."],
      ["Je ne sais plus si la dose a été donnée", "Regarde tout en haut, puis dans l'historique. Si rien n'est noté, demande aux autres avant de donner."],
      ["L'app ne m'a pas prévenu", "C'est normal : elle n'envoie pas de notification et ne sonne pas. Il faut l'ouvrir pour voir l'heure."],
      ["Je ne vois pas les notes des autres", { pas: ["Vérifie qu'Internet marche.", "Tout en bas de la page, touche « Paramètres », puis « Partage » : tu dois être connecté.", "Ferme l'app et ouvre-la de nouveau."] }],
      ["L'app refuse mon heure", "Elle est dans le futur. On peut noter au maximum 15 minutes à l'avance. Vérifie aussi la date."],
      ["J'ai un doute sur l'enfant ou sur une dose", { mots: ["145 | Tox Info Suisse, pour une dose en trop. Jour et nuit.", "144 | En cas d'urgence."] }]]],
  ],
  th: [
    ["book", "รู้จักแอป", "แอปใช้ทำอะไร และหน้าจอมีอะไรบ้าง", [
      ["แอปนี้ใช้ทำอะไร?", "แอปช่วยจำยาที่ให้และอุณหภูมิแทนคุณ และคำนวณเวลาให้ยาครั้งต่อไปด้วย", "คุณทำแค่สองอย่าง: บันทึกยาทุกครั้งที่ให้ และบันทึกอุณหภูมิทุกครั้งที่วัด"],
      ["สิ่งที่เห็นบนหน้าจอ จากบนลงล่าง", { mots: ["ด้านบนสุด | ยาครั้งล่าสุดและอุณหภูมิล่าสุดที่บันทึกไว้", "ยา | แต่ละกลุ่มมีช่องสี พร้อมเวลาให้ยาครั้งต่อไป", "อุณหภูมิ | ช่องสีสำหรับบันทึกอุณหภูมิ", "กราฟ | เส้นแสดงอุณหภูมิ", "ประวัติ | รายการทั้งหมดที่บันทึกไว้", "แถบด้านล่างสุด | “ตั้งค่า”: การแชร์ ข้อมูลยา การสำรองข้อมูล แบบอักษร และขนาดแอป “วิธีใช้”: หน้าต่างนี้"] }],
      ["เปิดและปิด", { mots: ["ส่วนต่าง ๆ ของหน้า | แตะหัวข้อเพื่อเปิด แตะอีกครั้งเพื่อปิด", "หน้าต่างแบบนี้ | แตะด้านนอกหน้าต่าง หรือแตะกากบาทด้านบนขวา", "ปิดเอง | ช่องยาและตั้งค่าจะปิดเองถ้าไม่แตะ 5 นาที ข้อมูลไม่หาย"] }],
      ["วางแอปไว้บนหน้าจอหลัก", { mots: ["iPhone | เปิดแอปใน Safari แตะรูปสี่เหลี่ยมที่มีลูกศรชี้ขึ้น แล้วแตะ “เพิ่มไปยังหน้าจอโฮม”", "Android | เปิดแอปใน Chrome แตะจุดสามจุดด้านบน แล้วแตะ “เพิ่มลงในหน้าจอหลัก”"] }]]],
    ["pill", "ให้ยา", "ดูสี ให้ยา แล้วบันทึก", [
      ["1. ดูสี", { mots: ["{vert:ตอนนี้} | สีเขียว: ให้ยาได้ตอนนี้", "{orange:16:30} | สีส้ม: รอจนถึงเวลาที่เขียนไว้ ข้าง ๆ มีบอกว่าเหลืออีกนานเท่าไร เช่น “อีก 4 ชม.”"] }],
      ["2. ให้ยา แล้วบันทึก", { pas: ["แตะช่องสีของยา ช่องจะเปิดออก", "ให้ยากับเด็ก", "หาชื่อยาที่ตรงกับบนกล่อง แตะชื่อที่ขีดเส้นใต้เพื่อดูรูปกล่องยาได้", "ทางขวาของชื่อยา แตะ [[ให้ยาแล้ว]] แอปจะบันทึกพร้อมเวลาตอนนี้"] }, "ช่องจะเปลี่ยนเป็นสีส้มและแสดงเวลาให้ยาครั้งต่อไป คุณไม่ต้องคำนวณเอง"],
      ["ให้ยาไปก่อนหน้านี้แล้ว", { pas: ["เปิดช่องยา", "ด้านล่างสุด แตะ “บันทึกยาที่ให้เวลาอื่น”", "เลือกวันที่ เวลา และยาที่ให้", "แตะ [[บันทึก]]"] }],
      ["ปุ่มเขียนว่า “ยังไม่ถึงเวลา”", "ยังไม่ถึงเวลาให้ยา ถ้าแตะ แอปจะถามให้ยืนยัน ยืนยันเฉพาะเมื่อให้ยาไปแล้วจริง ๆ"],
      ["กดผิด", "แตะ [_ยกเลิก_] ด้านล่างหน้าจอทันที ปุ่มนี้อยู่ 10 วินาที ถ้าเลยเวลาแล้ว ให้ลบรายการในประวัติ: ดูบทที่ 7"]]],
    ["warn", "เข้าใจเวลาและคำเตือน", "การคำนวณเวลา เครื่องหมาย ⚠️ และยาเกินขนาด", [
      ["แอปคำนวณเวลาอย่างไร", { mots: ["พาราเซตามอล | ครั้งล่าสุด + 6 ชั่วโมง ไม่เกิน 4 ครั้งใน 24 ชั่วโมง", "ยาต้านการอักเสบ | ครั้งล่าสุด + 8 ชั่วโมง ไม่เกิน 3 ครั้งใน 24 ชั่วโมง"] }, "ตัวอย่าง: ให้ Dafalgan เวลา 10:00 ให้พาราเซตามอลครั้งต่อไปได้เวลา 16:00", "นี่คือค่าเริ่มต้น เวลาจะเป็นไปตามที่เขียนไว้ในข้อมูลยาเสมอ"],
      ["Ponstan และ Algifor นับรวมกัน", "ทั้งสองเป็นยาต้านการอักเสบ ให้อย่างใดอย่างหนึ่งแล้ว ต้องรอก่อนให้อีกอย่างด้วย แอปนับรวมกันให้"],
      ["ยา 4 ครั้งถัดไป", "เมื่อเปิดช่องยา จะเห็นเวลา 4 ครั้งถัดไป โดยคิดว่าให้ยาแต่ละครั้งตรงเวลา"],
      ["เครื่องหมาย ⚠️", "ถ้าให้ยาเวลานั้น เด็กจะได้ยาเกินจำนวนสูงสุดใน 24 ชั่วโมงไป 1 ครั้ง", { pas: ["แตะเครื่องหมาย", "อ่านคำอธิบาย: จะแสดงยาที่ให้ไปแล้ว", "ถ้าทำได้ ให้รอถึงเวลาที่แนะนำ"] }],
      ["“ครั้งที่ 5 / 24 ชม.” หรือ “ครั้งที่ 4 / 24 ชม.”", "คือครั้งที่เกินมา: ครั้งที่ 5 ของพาราเซตามอล หรือครั้งที่ 4 ของยาต้านการอักเสบ หมออนุโลมให้เพิ่มได้ครั้งเดียวใน 24 ชั่วโมง ห้ามสองครั้ง หลังจากนั้นต้องเว้นระยะครั้งต่อไปให้นานขึ้นมาก", "ถ้าต่างกันไม่เกิน 30 นาที แอปจะไม่แสดงคำเตือนนี้"],
      ["⚠️ ระวัง ยาเกินขนาด", "มียาที่บันทึกไว้มากกว่าจำนวนสูงสุด", { pas: ["หยุดให้ยานี้ก่อน", "ดูประวัติ: อาจบันทึกซ้ำสองครั้ง ถ้าใช่ ให้ลบรายการที่เกิน", "ถ้าให้ยาไปจริง ๆ โทร 145 (Tox Info Suisse ตลอด 24 ชั่วโมง)"] }]]],
    ["thermo", "บันทึกอุณหภูมิ", "แตะสองครั้งก็บันทึกแล้ว", [
      ["อุณหภูมิตอนนี้", { pas: ["ที่ “อุณหภูมิ” แตะองศาบนแถบสี เช่น 38°", "ด้านล่าง แตะช่องที่ตรงกับค่าที่วัดได้ เช่น 38.4", "แอปบันทึกทันที พร้อมเวลาตอนนี้"] }],
      ["กรณีอื่น: แตะ “เวลาอื่น”", { mots: ["เมื่อไร? | วัดไว้ก่อนหน้านี้ หรือต่ำกว่า 37 °C หรือตั้งแต่ 41 °C ขึ้นไป", "ทำอย่างไร? | เลือกวันที่และเวลา พิมพ์อุณหภูมิ แล้วแตะ [[บันทึก]]"] }],
      ["กดผิด", "แตะลูกศรย้อนกลับเล็ก ๆ ข้างค่าล่าสุด ค่านั้นจะถูกลบ"],
      ["มีประกายขึ้นมา?", "จะขึ้นเมื่อบันทึกอุณหภูมิระหว่าง 36.5 ถึง 37.5 °C แค่เพื่อความสนุก"]]],
    ["pause", "หยุดยาหรือเริ่มใหม่", "เมื่อไม่ต้องให้ยานั้นแล้ว", [
      ["หยุดยา", { pas: ["แตะช่องสีเพื่อเปิดดูยา", "แตะช่องเล็กด้านบนขวา", "ยืนยัน แอปจะแสดงวันและเวลาที่หยุด และไม่คำนวณเวลาของยานี้อีก"] }],
      ["“หยุด” หรือ “พักยา”?", { mots: ["หยุด | สำหรับผู้ดูแล คือคนที่จัดการแอป เฉพาะผู้ดูแลเท่านั้นที่ยกเลิกได้", "พักยา | สำหรับคนอื่น เป็นการพักชั่วคราว ทุกคนยกเลิกได้"] }],
      ["เริ่มใหม่", { pas: ["แตะลูกศรเล็กของยาที่หยุดไว้", "แตะช่องเล็กด้านบนขวาอีกครั้ง", "ยืนยัน เวลาจะกลับมา"] }]]],
    ["chart", "อ่านกราฟ", "เส้นอุณหภูมิ ยา และเส้นช่วยอ่าน", [
      ["เส้นอุณหภูมิ", "จุดกลมแต่ละจุดคืออุณหภูมิหนึ่งค่า ยิ่งอยู่สูง อุณหภูมิยิ่งสูง สีเขียว: ต่ำ สีแดง: สูง"],
      ["เลือกช่วงเวลา", "ใช้นิ้วเลื่อนวงล้อไปทางซ้ายหรือขวา ช่วงเวลาที่เลือกอยู่ตรงกลาง ตัวใหญ่ ตั้งแต่ 30 นาทีจนถึงทั้งหมด"],
      ["ยาที่ให้", { mots: ["อยู่ตรงไหน? | ใต้เส้นอุณหภูมิ ตรงกับเวลาที่ให้ยา", "เม็ดยา | พาราเซตามอล 1 ครั้ง", "ถังดับเพลิง | ยาต้านการอักเสบ 1 ครั้ง", "×3 | ให้ยา 3 ครั้งในเวลาใกล้กัน", "ส่วนสีเทา “ต่อไป” | ยาครั้งถัดไปของแต่ละกลุ่ม เป็นเส้นประ แสดงเมื่อเลือกช่วงเวลาไม่เกิน 2 วัน"] }, "แตะรูปเหล่านี้เพื่อดูชื่อยา แตะที่อื่นเพื่อปิด"],
      ["ช่องสองช่องด้านล่าง", { mots: ["เส้น | แสดงค่าเฉลี่ย 24 ชั่วโมง ตั้งแต่ 18:00 ถึง 18:00 (เส้นบาง) และแนวโน้ม (จุดกลม) แนวโน้มบอกว่าอุณหภูมิกำลังขึ้นหรือลง", "ข้อความ | แสดงหรือซ่อนตัวเลข"] }]]],
    ["clock", "ค้นหาหรือแก้ไข", "ประวัติทีละรายการ", [
      ["หารายการ", { mots: ["วันอื่น | แตะวันที่เพื่อเปิดหรือปิดวันนั้น", "วงล้อ | เลือกทั้งหมด ยา ยากลุ่มเดียว หรืออุณหภูมิ", "วงล้อเล็ก | ที่ “อุณหภูมิ” เลือกตัวเลข ▲ เก็บค่าที่สูงกว่า ▼ เก็บค่าที่ต่ำกว่า"] }],
      ["แก้ไข", { pas: ["แตะรายการ รายการจะเปิดออก", "แตะ “แก้ไข”", "เปลี่ยนเวลา ยา หรืออุณหภูมิ", "แตะ [[บันทึก]]"] }],
      ["ลบ", { pas: ["แตะรายการ รายการจะเปิดออก", "แตะ “ลบ” แล้วยืนยัน"] }, "ถ้าแชร์ข้อมูลอยู่ รายการจะหายไปจากโทรศัพท์ทุกเครื่อง"],
      ["รวมวันที่ป่วยครั้งก่อน", { pas: ["ด้านล่างของประวัติ แตะ [_รวมวันที่ป่วย_]", "ใส่ชื่อ เช่น “ไข้หวัดใหญ่ 2026”", "เลือกวัน แล้วแตะ [[บันทึก]]"] }, "กราฟของช่วงนี้จะไม่นับวันเหล่านี้ ถ้าต้องการดูอีกครั้ง เลือกชื่อการป่วยเหนือกราฟ ไม่มีข้อมูลถูกลบ และการคำนวณยาไม่เปลี่ยน"],
      ["กดรีแอ็กชัน", "เมื่อแชร์ข้อมูล “กดรีแอ็กชัน” จะส่งรูปเล็ก ๆ เช่น บอกว่าเห็นแล้ว ไม่มีผลต่อการให้ยา"]]],
    ["people", "แชร์กับครอบครัว", "ข้อมูลเดียวกันในโทรศัพท์ทุกเครื่อง", [
      ["เข้าสู่ระบบ", { pas: ["ด้านล่างสุดของหน้า แตะ “ตั้งค่า” แล้วเปิด “แชร์ข้อมูล”", "แตะ [[เข้าสู่ระบบด้วย Google]]", "เลือกบัญชี Google ของคุณ"] }, "เข้าได้เฉพาะอีเมลที่ผู้ดูแลอนุญาต ถ้าเข้าไม่ได้ ให้ถามผู้ดูแล"],
      ["หลังจากนั้นทุกอย่างทำงานเอง", "สิ่งที่คุณบันทึก แก้ไข หรือลบ จะเปลี่ยนในเครื่องของคนอื่นด้วย ด้านบนของแอป จุดสีเขียวแสดงว่าใครเชื่อมต่ออยู่"],
      ["เปลี่ยนชื่อ สี และอีโมจิของฉัน", { pas: ["ด้านล่างสุดของหน้า แตะ “ตั้งค่า” แล้วเปิด “แชร์ข้อมูล”", "แตะการ์ดที่มีชื่อของคุณ ตัวเลือกจะเปิดออก", "เลือกตามที่ชอบ"] }, "ในประวัติ สีบอกว่าใครเป็นคนบันทึก"],
      ["“ออฟไลน์”", "โทรศัพท์ไม่มีอินเทอร์เน็ต คุณยังบันทึกได้ ข้อมูลจะส่งทีหลัง แต่อาจไม่เห็นยาที่คนอื่นให้ไปแล้ว", "ถามคนอื่นก่อนให้ยา"]]],
    ["gear", "ตั้งค่าแอป", "ภาษา แบบอักษร ขนาด", [
      ["เปลี่ยนภาษา", "แตะธงด้านบนขวา แอปจะเปลี่ยนระหว่างภาษาไทยกับภาษาฝรั่งเศส"],
      ["เปลี่ยนแบบอักษรของหัวข้อ", "ด้านล่างสุดของหน้า แตะ “ตั้งค่า” แล้วแตะ “แบบอักษร” เลือก Literata หรือ Bitter"],
      ["ขยายหรือย่อ", "ด้านล่างสุดของหน้า แตะ “ตั้งค่า” แล้วแตะ “ขนาด” เลือกขนาดของแอป “อัตโนมัติ” ใช้ตามการตั้งค่าของโทรศัพท์"],
      ["ควรรู้", "ตัวเลือกเหล่านี้มีผลกับโทรศัพท์ของคุณเท่านั้น ไม่มีผลกับเครื่องของคนอื่น"]]],
    ["gear", "ข้อมูลยาและการสำรองข้อมูล", "ส่วนใหญ่สำหรับผู้ดูแล", [
      ["ข้อมูลยา", "มีชื่อยา ขนาดยา ระยะห่างระหว่างครั้ง และจำนวนสูงสุดใน 24 ชั่วโมง เมื่อแชร์ข้อมูล เฉพาะผู้ดูแลเท่านั้นที่แก้ไขได้", "ให้กุมารแพทย์หรือเภสัชกรตรวจสอบตัวเลขเหล่านี้เสมอ"],
      ["สำรองข้อมูลอัตโนมัติ", "เมื่อแชร์ข้อมูล แอปจะทำสำเนาทุกชั่วโมงถ้ามีการเปลี่ยนแปลง หลังจาก 3 วันจะเก็บวันละครั้ง นาน 3 เดือน เฉพาะผู้ดูแลเท่านั้นที่นำสำเนากลับมาได้"],
      ["ปุ่มต่าง ๆ", { mots: ["สำรองข้อมูล | สร้างไฟล์เก็บไว้", "กู้คืนข้อมูล | นำไฟล์นั้นกลับเข้าแอป", "ส่งออกเป็น CSV | สร้างตาราง เช่น สำหรับให้หมอดู", "ลบประวัติทั้งหมด | ลบข้อมูลที่บันทึกไว้ทั้งหมด เฉพาะผู้ดูแล"] }]]],
    ["warn", "มีปัญหา?", "คำถามที่พบบ่อย", [
      ["ไม่เห็นปุ่ม “ให้ยาแล้ว”", "ช่องยาปิดอยู่ แตะช่องสีเพื่อเปิด"],
      ["จำไม่ได้ว่าให้ยาไปแล้วหรือยัง", "ดูด้านบนสุด แล้วดูในประวัติ ถ้าไม่มีบันทึกไว้ ให้ถามคนอื่นก่อนให้ยา"],
      ["แอปไม่ได้เตือนฉัน", "ไม่ใช่ความผิดปกติ: แอปไม่ส่งการแจ้งเตือนและไม่มีเสียง ต้องเปิดแอปเพื่อดูเวลา"],
      ["ไม่เห็นข้อมูลของคนอื่น", { pas: ["ตรวจดูว่าอินเทอร์เน็ตใช้ได้", "ด้านล่างสุดของหน้า แตะ “ตั้งค่า” แล้วเปิด “แชร์ข้อมูล”: คุณต้องเข้าสู่ระบบอยู่", "ปิดแอปแล้วเปิดใหม่"] }],
      ["แอปไม่ยอมรับเวลาที่ใส่", "เวลานั้นยังมาไม่ถึง บันทึกล่วงหน้าได้ไม่เกิน 15 นาที ตรวจดูวันที่ด้วย"],
      ["ไม่แน่ใจเรื่องเด็กหรือยาที่ให้", { mots: ["145 | Tox Info Suisse เมื่อได้ยาเกิน ตลอด 24 ชั่วโมง", "144 | กรณีฉุกเฉิน"] }]]],
  ],
  note: { fr: "L'app aide à se souvenir. Elle ne remplace ni la notice, ni un médecin.", th: "แอปนี้ช่วยเตือนความจำเท่านั้น ใช้แทนเอกสารกำกับยาหรือหมอไม่ได้" },
};
