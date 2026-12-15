// 폰 기울기 값을 유니티(C#)로 넘겨주는 다리.
// 값은 index.html 에 들어가는 스크립트(window.IronPixelTilt)가 deviceorientation 으로 채운다.
mergeInto(LibraryManager.library, {
  IronPixel_TiltValid: function () {
    var t = window.IronPixelTilt;
    return (t && t.valid && (performance.now() - t.stamp) < 1000) ? 1 : 0;
  },
  IronPixel_TiltRoll: function () {
    var t = window.IronPixelTilt;
    return t ? t.roll : 0;
  }
});
