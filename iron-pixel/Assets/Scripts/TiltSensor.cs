using UnityEngine;

namespace IronPixel
{
    /// <summary>
    /// 폰 기울기(화면을 핸들처럼 돌린 각도). 웹 빌드에서만 동작하고,
    /// 값은 index.html 에 들어가는 스크립트(Assets/Editor/WebGLTilt.html)가 만들어
    /// Assets/Plugins/WebGL/IronPixelTilt.jslib 를 통해 읽는다. 에디터·PC에서는 항상 꺼짐.
    /// </summary>
    [Unity.Scripting.LifecycleManagement.NoAutoStaticsCleanup]
    public static class TiltSensor
    {
#if UNITY_WEBGL && !UNITY_EDITOR
        [System.Runtime.InteropServices.DllImport("__Internal")] static extern int IronPixel_TiltValid();
        [System.Runtime.InteropServices.DllImport("__Internal")] static extern float IronPixel_TiltRoll();
#endif
        static float zero;

        /// <summary>센서 값이 들어오고 있는가 (아이폰은 허용 팝업을 눌러야 true)</summary>
        public static bool Active
        {
            get
            {
#if UNITY_WEBGL && !UNITY_EDITOR
                return IronPixel_TiltValid() != 0;
#else
                return false;
#endif
            }
        }

        static float Raw()
        {
#if UNITY_WEBGL && !UNITY_EDITOR
            return IronPixel_TiltRoll();
#else
            return 0f;
#endif
        }

        /// <summary>지금 든 자세를 기준(0도)으로 삼는다.</summary>
        public static void Calibrate() { zero = Raw(); }

        /// <summary>기준에서 시계 방향으로 몇 도 돌렸는가 (-180~180)</summary>
        public static float Relative()
        {
            return Mathf.DeltaAngle(zero, Raw());
        }
    }
}
