using System.IO;
using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEngine;

namespace IronPixel.EditorTools
{
    /// <summary>
    /// 웹 빌드 후 결과를 play/ 폴더(GitHub Pages)에 복사한다.
    /// 메뉴: Iron Pixel → Build Web
    /// 명령줄: Unity.exe -batchmode -quit -projectPath . -buildTarget WebGL -executeMethod IronPixel.EditorTools.WebBuild.Build
    /// </summary>
    static class WebBuild
    {
        const string OutDir = "Build/WebGL";
        const string PlayDir = "play";

        [MenuItem("Iron Pixel/Build Web")]
        public static void Build()
        {
            // 가로 화면 전용 (앱으로 낼 때도 적용). 웹에서는 index.html 의 '가로로 돌려 주세요' 안내가 대신한다.
            PlayerSettings.defaultInterfaceOrientation = UIOrientation.AutoRotation;
            PlayerSettings.allowedAutorotateToPortrait = false;
            PlayerSettings.allowedAutorotateToPortraitUpsideDown = false;
            PlayerSettings.allowedAutorotateToLandscapeLeft = true;
            PlayerSettings.allowedAutorotateToLandscapeRight = true;

            var report = BuildPipeline.BuildPlayer(new BuildPlayerOptions
            {
                scenes = new[] { "Assets/Scenes/Main.unity" },
                locationPathName = OutDir,
                target = BuildTarget.WebGL,
                targetGroup = BuildTargetGroup.WebGL,
                options = BuildOptions.None
            });

            if (report.summary.result != BuildResult.Succeeded)
            {
                Debug.LogError("[IronPixel] 웹 빌드 실패: " + report.summary.result);
                if (Application.isBatchMode) EditorApplication.Exit(1);
                return;
            }

            if (Directory.Exists(PlayDir)) Directory.Delete(PlayDir, true);
            CopyDir(OutDir, PlayDir);
            Debug.Log("[IronPixel] 웹 빌드 완료, play/ 에 복사함 (" + report.summary.totalSize + " bytes)");
        }

        static void CopyDir(string from, string to)
        {
            Directory.CreateDirectory(to);
            foreach (var f in Directory.GetFiles(from))
                File.Copy(f, Path.Combine(to, Path.GetFileName(f)), true);
            foreach (var d in Directory.GetDirectories(from))
                CopyDir(d, Path.Combine(to, Path.GetFileName(d)));
        }
    }
}
