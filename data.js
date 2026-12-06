/* توكتوك يصاحبي — بيانات اللعبة */

// الجملة اللي على ورا توكتوك اللاعب (بالنص اللي محمد طلبه)
const PLAYER_SLOGAN = 'رضا الوالدين اهم من رضا ابوك وامك';

// كل توكتوك له جملة مختلفة على وراه
const TUKS = [
  { id:'ragab', name:'أسطى رجب', role:'سواق من أيام الطوب الأحمر',
    body:'#1f7ae0', body2:'#12508f', roof:'#f2b23a',
    slogan:'سيبني أعدي، أنا مستعجل على قدري', player:true },
  { id:'hamada', name:'حمادة الشبح', role:'فرامل على الله',
    body:'#d1462f', body2:'#8f2417', roof:'#2b2b2b',
    slogan:'ماتقربش، فرامل ما اشتغلتش من أول يوم', player:true },
  { id:'kheiria', name:'أم خيرية', role:'بطة الحارة الأولانية',
    body:'#17a2a8', body2:'#0d5c63', roof:'#ff7aa2',
    slogan:'عين الحسود فيها عود، وأنا فيها بنزين', player:true },
  { id:'elbrins', name:'البرنس', role:'شايف نفسه شوية',
    body:'#8a4bd6', body2:'#5a2b93', roof:'#f2b23a',
    slogan:'بيتزا وتوكتوك، ومفيش حد بيلحقني', player:true },
  { id:'abdo', name:'عبده الميكانيكي', role:'بيصلّح وهو سايق',
    body:'#8d9aa5', body2:'#5c6873', roof:'#f26b1f',
    slogan:'حسبي الله ونعم الوكيل في اللي مش بيدّي إشارة', player:true },
  { id:'simsim', name:'سمسم', role:'لسه بيسخّن',
    body:'#f26b1f', body2:'#b44708', roof:'#37c26b',
    slogan:'إوعى تسبقني، أنا لسه بسخّن', player:true },
  { id:'saber', name:'عم صابر', role:'قاعد من الفجر',
    body:'#c9a227', body2:'#8a6d13', roof:'#5b4636',
    slogan:'ماتبصش ورا، الماضي عدّى', player:false },
  { id:'nouna', name:'نونة', role:'بتبيع شاي على الناصية',
    body:'#e0b23a', body2:'#a67c12', roof:'#a35bd6',
    slogan:'الدنيا زحمة والقلب فاضي', player:false },
  { id:'magdy', name:'كابتن مجدي', role:'كان سواق ميكروباص زمان',
    body:'#2b4b7a', body2:'#16304f', roof:'#4fc3d9',
    slogan:'أنا سايق وأنت متنرفز، ماتفرقش', player:false },
  { id:'hoda', name:'حودة', role:'ابن الأصول',
    body:'#2f8f4e', body2:'#1b5c31', roof:'#f4f1e6',
    slogan:'ابن الأصول بيرجع بالتوكتوك', player:false },
  { id:'fathy', name:'أسطى فتحي', role:'بيشتغل بالعافية',
    body:'#3aa7a0', body2:'#1f6f6a', roof:'#f2b23a',
    slogan:'عضه اسد ولا نظرت حسد', player:false },
  { id:'hamada2', name:'حمادة النص', role:'نصه كلام ونصه بنزين',
    body:'#b0453a', body2:'#7a2a22', roof:'#e8d9b0',
    slogan:'الغلا غلا والفقر فقر، بس التوكتوك فيه بنزين', player:false },
  { id:'mansour', name:'الشيخ منصور', role:'بيدعي وهو سايق',
    body:'#2f6f4e', body2:'#1d4a33', roof:'#f4f1e6',
    slogan:'اللي يحب النبي يزود السرعة', player:false },
  { id:'soso', name:'سوسو', role:'بتبيع عطر في الشارع',
    body:'#d95f8a', body2:'#a33660', roof:'#ffe08a',
    slogan:'ماتبصليش، أنا مش بتاع نصيب', player:false },
  { id:'qandeel', name:'عم قنديل', role:'صاحب أقدم توكتوك في الحارة',
    body:'#c9a227', body2:'#8a6d13', roof:'#7a4b2a',
    slogan:'يا ما في الجراج يا صبر', player:false },
  { id:'shaban', name:'أسطى شعبان', role:'بيحسب كل قرش',
    body:'#4f6bb0', body2:'#2f447a', roof:'#f2b23a',
    slogan:'دقة بدقة ولو زدتم زدنا الفرامل', player:false },
  { id:'hegazy', name:'حجازي', role:'مطمّن وخلاص',
    body:'#7a8b3f', body2:'#4f5c22', roof:'#e8e2d0',
    slogan:'اتوكل على الله وسيبني أعدي', player:false },
  { id:'bondok', name:'بندق', role:'صاحبك اللي بيهرب من الحساب',
    body:'#a85f1f', body2:'#753d0c', roof:'#2b2b2b',
    slogan:'صاحبك اللي مايقدرش يلحقني', player:false },
  { id:'zaki', name:'عم زكي', role:'بياخد أجرة الزحمة',
    body:'#5f8b9e', body2:'#3a5f6e', roof:'#f4f1e6',
    slogan:'الأجرة على قد الزحمة', player:false },
  { id:'tito', name:'تيتو', role:'لسه بيتعلم السواقة',
    body:'#d1462f', body2:'#93241a', roof:'#37c26b',
    slogan:'أنا مش بسرع، أنا بسخّن العجل', player:false },
  { id:'abohamid', name:'أبو حميد', role:'بيحلف إنه بتاع حلال',
    body:'#2b7f8f', body2:'#155b68', roof:'#f2b23a',
    slogan:'ماتحسدنيش، التوكتوك ده بتاع حلال', player:false },
  { id:'samy', name:'أسطى سامي', role:'كان ناوي يجيب عربية',
    body:'#c25a9a', body2:'#8a2f6a', roof:'#f2b23a',
    slogan:'كانت النية عربية بس التوكتوك مسك فيا', player:false },
  { id:'nawal', name:'نوال', role:'بتحب التوكتوك أكتر من العربيات',
    body:'#d98c1f', body2:'#9c5c05', roof:'#8a4bd6',
    slogan:'حبيتها وقعدنا نلوكلوك اتريهااا طمعانة ف التوكتوك', player:false }
];

// تقسيم الجمل لسطور قصيرة (مرة واحدة، أخف على الموبايل)
function chunkSlogan(txt, maxChars) {
  var words = txt.split(' '), out = [], cur = '';
  for (var i = 0; i < words.length; i++) {
    var test = cur ? cur + ' ' + words[i] : words[i];
    if (test.length > maxChars && cur) { out.push(cur); cur = words[i]; } else { cur = test; }
  }
  if (cur) out.push(cur);
  return out;
}
TUKS.forEach(function (t) { t._lines = chunkSlogan(t.slogan, 15); });

// تعليقات خفيفة وقت اللعب — من غير تجاوز
const RIVAL_QUIPS = [
  'يا أسطى، التوكتوك ده بياخد بنزين ولا شاي؟',
  'الكلاكس بتاعي بيشتكي منك يا معلم',
  'أنا ملك الحارة، ارجع ورا شوية',
  'شكلك كده هتتأخر على الشغل',
  'هات لي غيرك يا حبيبي',
  'ده أنا بطل الفشن كلها',
  'بص في المراية… أه ما فيش مراية',
  'يا عم أنا واقف هنا من الفجر',
  'حد يلحق يشتري لي توكتوك جديد',
  'الطريق ده بتاعي، اسأل أي حد',
  'أنا مش سريع، أنا بس مش بحب الفرامل',
  'واحد شاي وواحد توكتوك، لو سمحت'
];

const PLAYER_QUIPS = [
  'عدّيتك يا أسطى… السلام عليكم',
  'خد بالك من نفسك يا معلم',
  'التوكتوك بتاعي بيجري بالنية',
  'ده أنا ابن الحارة يا بيه',
  'الطريق سالك والقلب مبسوط',
  'كلاكس… وبعدين نتكلم',
  'يا جماعة أنا رايح مشوار مهم'
];

// محطات المشوار — الفشن أول محطة والفقاعي آخر محطة
const STREETS = [
  { name:'الفشن', sky:['#7ec8e3','#cdeef7'], sun:'#fff3c4', road:'#5a5f66', road2:'#4c5157', side:'#e8dcc0', wall:['#e3cba3','#d9b98a','#cbb894','#e8d3ae'], accent:'#c0563a', night:false },
  { name:'هربشنت', sky:['#0b2a4a','#1c5c7a'], sun:'#f4f1d0', road:'#3f444a', road2:'#34383d', side:'#b9b2a0', wall:['#9fb0b8','#8d9ea6','#a9b7bc','#c2ccd0'], accent:'#2a7f8c', night:true },
  { name:'الشراهنة', sky:['#f6b26b','#f7dfa5'], sun:'#ffd166', road:'#575b60', road2:'#494d52', side:'#e0cfa8', wall:['#e6c79c','#d7ae7d','#cdb08b','#e9d6b0'], accent:'#8c3b2e', night:false },
  { name:'الشوشة', sky:['#8e6bb3','#f0a6a0'], sun:'#ffd9a0', road:'#4e5257', road2:'#414549', side:'#cfc2a5', wall:['#dcc39c','#c9a97f','#bfa98c','#e0cdac'], accent:'#3f6b52', night:false },
  { name:'سدس', sky:['#f0b25a','#ffe6b0'], sun:'#fff0b8', road:'#6b6055', road2:'#5b5148', side:'#e2cfa2', wall:['#e8c79a','#dbb079','#cf9f6a','#f0d9b0'], accent:'#a34b2a', night:false },
  { name:'الفقاعي', sky:['#f0b25a','#ffe6b0'], sun:'#fff0b8', road:'#6b6055', road2:'#5b5148', side:'#e2cfa2', wall:['#e8c79a','#dbb079','#cf9f6a','#f0d9b0'], accent:'#a34b2a', night:false }
];

// أنواع العوائق
const TRAFFIC = {
  microbus:{ w:0.46, speed:0.42, tall:1.55, label:'ميكروباص', color:'#e9e4d8' },
  caro:{ w:0.34, speed:0.22, tall:1.15, label:'كارو', color:'#8a6a3f' },
  truck:{ w:0.5, speed:0.3, tall:1.9, label:'نقل', color:'#c8b28a' },
  tuk:{ w:0.3, speed:0.5, tall:1.2, label:'توكتوك', color:null },
  koshary:{ w:0.3, speed:0.18, tall:1.0, label:'كشري', color:'#c0552f' },
  pothole:{ w:0.26, speed:0, tall:0, label:'حفرة', color:'#2c2c2c' },
  trash:{ w:0.24, speed:0, tall:0.35, label:'زبالة', color:'#7a6b4a' },
  cat:{ w:0.12, speed:-0.25, tall:0.35, label:'قطة', color:'#c98a4b' }
};

const PICKUPS = {
  coin:{ w:0.16, kind:'coin' },
  tea:{ w:0.18, kind:'tea' },
  bread:{ w:0.18, kind:'bread' }
};

// لافتات المحلات
const SHOP_SIGNS = ['كشري الفشن','فول وطعمية','بقالة أم سعيد','ميكانيكا أسطى رمضان','حلاق الأمل','عصير قصب','سوبر ماركت النور','فرن الفجر','توك توك للإيجار','بطاطس بالفرن'];
