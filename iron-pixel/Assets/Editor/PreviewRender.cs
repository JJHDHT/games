using System;
using System.IO;
using UnityEditor;
using UnityEngine;

namespace IronPixel.EditorTools
{
    /// <summary>
    /// 장면을 PNG 한 장(컨택트 시트)으로 뽑아서 에디터를 안 열고도 그림을 확인한다.
    /// Unity.exe -batchmode -quit -projectPath . -executeMethod IronPixel.EditorTools.PreviewRender.Run -previewOut C:/경로/sheet.png
    /// </summary>
    static class PreviewRender
    {
        const int Zoom = 4;

        public static void Run()
        {
            string outPath = "preview-sheet.png";
            string[] args = Environment.GetCommandLineArgs();
            for (int i = 0; i < args.Length - 1; i++) if (args[i] == "-previewOut") outPath = args[i + 1];

            float[] stat = { 30f, 35f, 45f, 18f };
            int cols = 3, rows = 3;
            int cw = PixelArt.W * Zoom, ch = PixelArt.H * Zoom;
            var sheet = new Texture2D(cw * cols, ch * rows, TextureFormat.RGBA32, false);

            var benchBg = new PixelCanvas(PixelArt.W, PixelArt.H);
            BenchArt.DrawBackground(benchBg);
            var benchSnap = benchBg.Snapshot();
            var gymBg = new PixelCanvas(PixelArt.W, PixelArt.H);
            PixelArt.DrawGym(gymBg);
            var gymSnap = gymBg.Snapshot();

            // (표정 강도, 실패, 부상, 바 각도, 높이, 무게)
            float[,] bench = {
                { 0f, 0, 0, 0f, 1f, 40f },
                { 0.35f, 0, 0, 6f, 1f, 60f },
                { 0.65f, 0, 0, -10f, 0.5f, 90f },
                { 0.95f, 0, 0, 14f, 0.1f, 140f },
                { 1f, 1, 0, 33f, 0.3f, 140f },
                { 0.5f, 0, 1, 0f, 0.25f, 100f },
            };
            for (int i = 0; i < 6; i++)
            {
                var c = new PixelCanvas(PixelArt.W, PixelArt.H);
                c.Restore(benchSnap);
                BenchView v = new BenchView();
                v.stat = stat; v.time = 0.37f + i * 0.11f; v.weight = bench[i, 5];
                v.face = new FaceState { strain = bench[i, 0], fail = bench[i, 1] > 0, hurt = bench[i, 2] > 0, time = v.time };
                v.hurt = v.face.hurt;
                v.barAngle = bench[i, 3]; v.height = bench[i, 4];
                BenchArt.DrawLifter(c, v);
                Blit(sheet, c, i % cols, i / cols, cw, ch, rows);
            }

            // 옆모습 운동 + 우상단 페이스캠
            Pose[] poses = { Pose.Squat, Pose.Deadlift, Pose.Curl };
            float[] strains = { 0.9f, 0.6f, 0.3f };
            for (int i = 0; i < 3; i++)
            {
                var c = new PixelCanvas(PixelArt.W, PixelArt.H);
                c.Restore(gymSnap);
                LifterView lv = new LifterView();
                lv.pose = poses[i]; lv.param = 0.6f; lv.weight = 80f; lv.stat = stat; lv.fatigue = 30f;
                lv.strain = strains[i] > 0.5f; lv.time = 0.5f; lv.x = 80;
                PixelArt.DrawLifter(c, lv);
                FaceArt.DrawCam(c, new FaceState { strain = strains[i], time = 0.5f + i * 0.13f });
                Blit(sheet, c, i, 2, cw, ch, rows);
            }

            sheet.Apply();
            string dir = Path.GetDirectoryName(Path.GetFullPath(outPath));
            if (!string.IsNullOrEmpty(dir)) Directory.CreateDirectory(dir);
            File.WriteAllBytes(outPath, sheet.EncodeToPNG());
            Debug.Log("[IronPixel] 미리보기 저장: " + outPath);
        }

        static void Blit(Texture2D sheet, PixelCanvas c, int col, int row, int cw, int ch, int rows)
        {
            Color32[] src = c.Snapshot();
            int ox = col * cw, oy = (rows - 1 - row) * ch;
            var block = new Color32[cw * ch];
            for (int y = 0; y < ch; y++)
                for (int x = 0; x < cw; x++)
                    block[y * cw + x] = src[(y / Zoom) * c.W + (x / Zoom)];
            sheet.SetPixels32(ox, oy, cw, ch, block);
        }
    }
}
