/* 운동기록 앱 ↔ 구글 드라이브 연결 (Apps Script 웹 앱)
   - 실행: 나 / 액세스: 모든 사용자
   - 연결 키(KEY)가 맞는 요청만 받음. 키는 스크립트 속성에만 저장되고 코드·깃허브에는 없음
   - 저장: 「운동기록 백업」 폴더의 운동기록-최신.json + 날짜별 사본(운동기록-일별-YYYY-MM-DD.json)
   - 불러오기: 폴더에서 가장 최근에 바뀐 .json */
var FOLDER_ID = '1_m3kNJZRQpdfW94eZFzf80tKA-iidXtV';
var MAIN = '운동기록-최신.json';
var APP = 'https://tms01274.github.io/workout/';

function setup() {
  var p = PropertiesService.getScriptProperties();
  if (!p.getProperty('KEY')) {
    p.setProperty('KEY', (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''));
  }
  DriveApp.getFolderById(FOLDER_ID).getName();
  Logger.log('KEY=' + p.getProperty('KEY'));
}

function key_() { return PropertiesService.getScriptProperties().getProperty('KEY'); }
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function doGet(e) { return out_({ ok: true, app: 'split2-drive' }); }

function doPost(e) {
  var q = {};
  try { q = JSON.parse(e.postData.contents); } catch (x) { return out_({ ok: false, err: 'body' }); }
  var k = key_();
  if (!k || q.k !== k) return out_({ ok: false, err: 'key' });
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var f = DriveApp.getFolderById(FOLDER_ID);
    if (q.a === 'save') {
      var txt = String(q.data || '');
      var d = JSON.parse(txt);
      if (!d || d.app !== 'split2' || !d.sessions) return out_({ ok: false, err: 'data' });
      put_(f, MAIN, txt);
      var day = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');
      put_(f, '운동기록-일별-' + day + '.json', txt);
      return out_({ ok: true, ts: Date.now() });
    }
    if (q.a === 'load') {
      var best = null, it = f.getFiles();
      while (it.hasNext()) {
        var x = it.next();
        if (!/\.json$/.test(x.getName())) continue;
        if (!best || x.getLastUpdated() > best.getLastUpdated()) best = x;
      }
      if (!best) return out_({ ok: true, data: null });
      return out_({ ok: true, name: best.getName(), updated: best.getLastUpdated().getTime(), data: best.getBlob().getDataAsString('UTF-8') });
    }
    return out_({ ok: true, ping: 1 });
  } finally {
    lock.releaseLock();
  }
}

function put_(f, name, txt) {
  var it = f.getFilesByName(name);
  if (it.hasNext()) it.next().setContent(txt);
  else f.createFile(name, txt, 'application/json');
}
