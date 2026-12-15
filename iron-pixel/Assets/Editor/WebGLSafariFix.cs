using System;
using System.IO;
using UnityEditor;
using UnityEditor.Build;
using UnityEditor.Build.Reporting;
using UnityEngine;

namespace IronPixel.EditorTools
{
    /// <summary>
    /// 웹(WebGL) 빌드가 끝나면 index.html 에 "JSPI 끄기" 스크립트를 넣는다.
    ///
    /// 왜: Unity 6.7 웹 빌드는 브라우저에 JSPI(WebAssembly.promising)가 있으면 그걸 쓰는데,
    /// 터치 이벤트 처리 중에 promising() 밖에서 Suspending 함수를 불러서
    /// JSPI를 지원하는 아이폰 사파리에서 화면을 터치하자마자
    /// "SuspendError: Suspending function called outside of a promising() context" 로 멈춘다.
    /// JSPI를 숨기면 Unity가 JSPI 없는 브라우저용 방식으로 돌아서 정상 동작한다.
    ///
    /// 빌드할 때마다 Unity가 index.html 을 새로 만들기 때문에 손으로 고치면 사라진다.
    /// 그래서 빌드 직후 자동으로 넣는다. 이미 들어 있으면 다시 넣지 않는다.
    /// </summary>
    class WebGLSafariFix : IPostprocessBuildWithReport
    {
        public int callbackOrder { get { return 0; } }

        const string Marker = "iron-pixel-jspi-off";

        const string Snippet =
            "    <!-- " + Marker + " -->\n" +
            "    <script>\n" +
            "      // 아이폰 사파리 터치 멈춤 우회: JSPI를 숨겨 Unity가 JSPI 없는 방식으로 돌게 한다.\n" +
            "      // (Assets/Editor/WebGLSafariFix.cs 가 빌드 때 넣음)\n" +
            "      (function () {\n" +
            "        try {\n" +
            "          if (typeof WebAssembly === \"object\" && WebAssembly && WebAssembly.promising) {\n" +
            "            delete WebAssembly.promising;\n" +
            "            delete WebAssembly.Suspending;\n" +
            "            if (WebAssembly.promising) WebAssembly.promising = undefined;\n" +
            "          }\n" +
            "        } catch (e) {\n" +
            "          console.warn(\"JSPI off failed\", e);\n" +
            "        }\n" +
            "      })();\n" +
            "    </script>\n";

        public void OnPostprocessBuild(BuildReport report)
        {
            if (report.summary.platform != BuildTarget.WebGL) return;

            string path = Path.Combine(report.summary.outputPath, "index.html");
            if (!File.Exists(path))
            {
                Debug.LogWarning("[IronPixel] index.html 을 못 찾아서 아이폰 터치 우회 스크립트를 못 넣었어요: " + path);
                return;
            }

            string html = File.ReadAllText(path);
            if (html.Contains(Marker)) return;

            int at = html.IndexOf("</head>", StringComparison.OrdinalIgnoreCase);
            if (at < 0)
            {
                Debug.LogWarning("[IronPixel] index.html 에 </head> 가 없어서 아이폰 터치 우회 스크립트를 못 넣었어요.");
                return;
            }

            File.WriteAllText(path, html.Insert(at, Snippet));
            Debug.Log("[IronPixel] 아이폰 터치 우회 스크립트를 index.html 에 넣었어요.");
        }
    }
}
