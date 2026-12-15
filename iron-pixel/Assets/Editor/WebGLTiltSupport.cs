using System;
using System.IO;
using UnityEditor;
using UnityEditor.Build;
using UnityEditor.Build.Reporting;
using UnityEngine;

namespace IronPixel.EditorTools
{
    /// <summary>
    /// 웹 빌드가 끝나면 index.html 에 Assets/Editor/WebGLTilt.html 내용을 넣는다.
    ///  - 폰 기울기 센서 읽기 (아이폰은 '터치해서 시작' 화면에서 허용 팝업)
    ///  - 세로 화면일 때 '가로로 돌려 주세요' 안내
    /// 빌드 때마다 Unity 가 index.html 을 새로 만들기 때문에 빌드 직후 자동으로 넣는다.
    /// </summary>
    class WebGLTiltSupport : IPostprocessBuildWithReport
    {
        public int callbackOrder { get { return 1; } }

        const string Marker = "iron-pixel-tilt";

        public void OnPostprocessBuild(BuildReport report)
        {
            if (report.summary.platform != BuildTarget.WebGL) return;

            string src = Path.Combine(Application.dataPath, "Editor/WebGLTilt.html");
            string path = Path.Combine(report.summary.outputPath, "index.html");
            if (!File.Exists(src) || !File.Exists(path))
            {
                Debug.LogWarning("[IronPixel] 기울기 센서 스크립트를 넣지 못했어요 (파일 없음): " + src + " / " + path);
                return;
            }

            string html = File.ReadAllText(path);
            if (html.Contains(Marker)) return;

            int at = html.LastIndexOf("</body>", StringComparison.OrdinalIgnoreCase);
            if (at < 0)
            {
                Debug.LogWarning("[IronPixel] index.html 에 </body> 가 없어서 기울기 센서 스크립트를 못 넣었어요.");
                return;
            }

            File.WriteAllText(path, html.Insert(at, File.ReadAllText(src) + "\n"));
            Debug.Log("[IronPixel] 기울기 센서·가로 안내 스크립트를 index.html 에 넣었어요.");
        }
    }
}
