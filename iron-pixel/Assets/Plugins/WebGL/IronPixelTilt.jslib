// 폰 기울기 값과 '터치 화면인가'를 유니티(C#)로 넘겨주는 다리.
// 값은 index.html 에 들어가는 스크립트(window.IronPixelTilt)가 deviceorientation 으로 채운다.
mergeInto(LibraryManager.library, {
  IronPixel_TiltValid: function () {
    var t = window.IronPixelTilt;
    return (t && t.valid && (performance.now() - t.stamp) < 1000) ? 1 : 0;
  },
  IronPixel_TiltRoll: function () {
    var t = window.IronPixelTilt;
    return t ? t.roll : 0;
  },
  // 손가락이 주 입력인 기기면 1 (PC 키 안내를 숨긴다). 주소 뒤 ?touch=1 / ?touch=0 으로 강제할 수 있다.
  IronPixel_TouchUi: function () {
    try {
      var q = String(window.location.search || '');
      if (/[?&]touch=1(&|$)/.test(q)) return 1;
      if (/[?&]touch=0(&|$)/.test(q)) return 0;
      return (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ? 1 : 0;
    } catch (e) { return 0; }
  }
});
