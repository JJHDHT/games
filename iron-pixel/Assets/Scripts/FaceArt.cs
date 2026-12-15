using UnityEngine;

namespace IronPixel
{
    public struct FaceState
    {
        public float strain;   // 0~1: 힘이 들어가는 정도
        public bool hurt;      // 부상: X 눈 + 빨갛게 번쩍
        public bool fail;      // 실패: 창백 + X 눈 + 혀
        public float time;
    }

    /// <summary>
    /// 힘줄수록 점점 웃기게 찌그러지는 얼굴 (위에서 본 정면 얼굴).
    /// 단계: 평온 → 이 악물기 → ><로 눈 감고 입 쩍 → 눈알 튀어나옴 + 혀 + 머리카락 곤두서기
    /// </summary>
    public static class FaceArt
    {
        static readonly Color32 O = new Color32(28, 22, 30, 255);
        static readonly Color32 SkinCalm = new Color32(238, 184, 140, 255);
        static readonly Color32 SkinRed = new Color32(232, 92, 80, 255);
        static readonly Color32 SkinDeep = new Color32(196, 44, 60, 255);
        static readonly Color32 SkinPale = new Color32(214, 206, 160, 255);
        static readonly Color32 Hair = new Color32(58, 38, 28, 255);
        static readonly Color32 Band = new Color32(245, 245, 245, 255);
        static readonly Color32 White = new Color32(252, 252, 252, 255);
        static readonly Color32 MouthIn = new Color32(74, 18, 36, 255);
        static readonly Color32 Tongue = new Color32(238, 104, 128, 255);
        static readonly Color32 Vein = new Color32(150, 28, 64, 255);
        static readonly Color32 Cheek = new Color32(248, 132, 120, 255);
        static readonly Color32 Sweat = new Color32(150, 210, 255, 255);
        static readonly Color32 Steam = new Color32(220, 220, 232, 255);

        /// <summary>우상단 얼굴 창(페이스캠). 옆모습 운동에서 표정을 보여준다.</summary>
        public static void DrawCam(PixelCanvas c, FaceState f)
        {
            const int x0 = 2, y0 = 50, w = 27, h = 28;
            c.Rect(x0 - 1, y0 - 1, w + 2, h + 2, O);
            c.Rect(x0, y0, w, h, new Color32(50, 42, 70, 255));
            c.Rect(x0, y0 + h - 2, w, 2, new Color32(214, 64, 64, 255)); // 빨간 REC 띠
            Draw(c, x0 + w * 0.5f, y0 + 13f, 9.2f, f);
        }

        public static void Draw(PixelCanvas c, float cx, float cy, float r, FaceState f)
        {
            float s = Mathf.Clamp01(f.strain);
            float sm = s * s * (3f - 2f * s);
            float t = f.time;
            bool shaky = s > 0.7f || f.hurt;
            if (shaky)
            {
                cx += Mathf.Round(Mathf.Sin(t * 55f));
                cy += Mathf.Round(Mathf.Cos(t * 47f) * 0.6f);
            }
            float rx = r * (1f + 0.28f * sm);
            float ry = r * (1f - 0.22f * sm);
            if (f.hurt) { rx = r * 1.12f; ry = r * 0.92f; }
            else if (f.fail) { rx = r * 1.05f; ry = r * 0.95f; }

            Color32 skin;
            if (f.fail) skin = SkinPale;
            else if (f.hurt) skin = Mathf.Sin(t * 30f) > 0f ? SkinDeep : SkinRed;
            else
            {
                skin = Color32.Lerp(SkinCalm, SkinRed, Mathf.Clamp01(s * 1.4f));
                if (s > 0.8f) skin = Color32.Lerp(skin, SkinDeep, (s - 0.8f) / 0.2f);
            }

            int X = Mathf.RoundToInt(cx), Y = Mathf.RoundToInt(cy);
            int irx = Mathf.RoundToInt(rx), iry = Mathf.RoundToInt(ry);

            // 곤두선 머리카락 (극한)
            if (s > 0.85f)
            {
                int top = Y + iry + 1;
                for (int k = -2; k <= 2; k++)
                {
                    int h = 2 + ((k + 2) % 2) + (Mathf.Sin(t * 20f + k) > 0f ? 1 : 0);
                    c.Rect(X + k * 2, top, 1, h, Hair);
                }
            }

            // 귀
            c.Disk(X - rx - 0.5f, Y - 1, 2, O);
            c.Disk(X + rx + 0.5f, Y - 1, 2, O);
            c.Disk(X - rx - 0.5f, Y - 1, 1, skin);
            c.Disk(X + rx + 0.5f, Y - 1, 1, skin);

            // 얼굴 (윤곽 + 머리카락 + 머리띠)
            int bx = Mathf.CeilToInt(rx) + 2, by = Mathf.CeilToInt(ry) + 2;
            for (int dy = -by; dy <= by; dy++)
                for (int dx = -bx; dx <= bx; dx++)
                {
                    float ox = dx / (rx + 1f), oy = dy / (ry + 1f);
                    if (ox * ox + oy * oy > 1f) continue;
                    float nx = dx / rx, ny = dy / ry;
                    if (nx * nx + ny * ny > 1f) { c.Set(X + dx, Y + dy, O); continue; }
                    Color32 col = skin;
                    if (ny > 0.58f) col = Hair;
                    else if (ny > 0.30f) col = Band;
                    c.Set(X + dx, Y + dy, col);
                }

            int ex = Mathf.RoundToInt(0.42f * rx);
            int eyeY = Y - 1;
            int browY = Y + 2;
            int my = Y - Mathf.RoundToInt(0.52f * ry);

            // 볼 부풀리기
            if (s >= 0.55f && !f.hurt && !f.fail)
            {
                int cr = s >= 0.85f ? 3 : 2;
                c.Disk(X - 0.74f * rx, my + 1, cr, Cheek);
                c.Disk(X + 0.74f * rx, my + 1, cr, Cheek);
            }

            // 힘줄(이마)
            if (s > 0.6f && !f.fail)
            {
                int vx = X + Mathf.RoundToInt(0.32f * rx), vy = Y + Mathf.RoundToInt(0.62f * ry);
                c.Set(vx, vy, Vein); c.Set(vx, vy - 1, Vein); c.Set(vx - 1, vy - 2, Vein); c.Set(vx + 1, vy - 2, Vein);
                if (s > 0.85f)
                {
                    vx = X - Mathf.RoundToInt(0.4f * rx);
                    c.Set(vx, vy, Vein); c.Set(vx, vy - 1, Vein); c.Set(vx + 1, vy - 2, Vein); c.Set(vx - 1, vy - 2, Vein);
                }
            }

            // 눈썹 + 눈
            Brow(c, X - ex, browY, 1, s, f);
            Brow(c, X + ex, browY, -1, s, f);
            Eye(c, X - ex, eyeY, 1, s, f, -1);
            Eye(c, X + ex, eyeY, -1, s, f, 1);

            // 콧구멍
            if (s > 0.7f) { c.Set(X - 1, Y - 3, O); c.Set(X + 1, Y - 3, O); }
            else c.Set(X, Y - 3, new Color32(206, 146, 108, 255));

            Mouth(c, X, my, irx, s, f);

            // 땀
            if (s > 0.35f || f.hurt)
            {
                int ph = (int)((t * 10f) % 9f);
                int ph2 = (int)((t * 10f + 4f) % 9f);
                c.Set(X + irx + 2, Y + iry - 1 - ph, Sweat);
                c.Set(X + irx + 2, Y + iry - 2 - ph, Sweat);
                c.Set(X - irx - 2, Y + iry - 1 - ph2, Sweat);
            }
            if (s > 0.8f)
            {
                float fl = (t * 16f) % 8f;
                int fx = Mathf.RoundToInt(irx + 2 + fl * 0.7f);
                int fy = Mathf.RoundToInt(iry * 0.5f + fl * 0.6f - fl * fl * 0.16f);
                c.Set(X + fx, Y + fy, Sweat); c.Set(X - fx, Y + fy, Sweat);
            }
            // 김
            if (s > 0.92f)
            {
                int up = (int)((t * 8f) % 7f);
                c.Disk(X - 3 + Mathf.RoundToInt(Mathf.Sin(t * 5f)), Y + iry + 5 + up, 1, Steam);
                c.Disk(X + 4 + Mathf.RoundToInt(Mathf.Cos(t * 4f)), Y + iry + 7 + ((up + 3) % 7), 1, Steam);
            }
        }

        static void Brow(PixelCanvas c, int X, int Y, int dir, float s, FaceState f)
        {
            if (f.fail) { c.Rect(X - 2, Y, 4, 1, O); return; }
            for (int k = -2; k <= 2; k++)
            {
                int inner = k * dir;                // 양수 = 얼굴 중앙 쪽
                int by;
                int thick = 1;
                if (f.hurt) by = Y + Mathf.RoundToInt(1.5f * (inner + 2) / 4f);          // 걱정스러운 팔자 눈썹
                else if (s < 0.25f) by = Y;
                else
                {
                    int drop = s < 0.55f ? 1 : 2;
                    by = Y - Mathf.RoundToInt(drop * (inner + 2) / 4f);                 // 안쪽이 내려온 화난 눈썹
                    if (s >= 0.55f) thick = 2;
                }
                c.Rect(X + k, by, 1, thick, O);
            }
        }

        static void Eye(PixelCanvas c, int X, int Y, int dir, float s, FaceState f, int side)
        {
            if (f.hurt || f.fail)
            {
                c.Set(X, Y, O);
                c.Set(X - 1, Y + 1, O); c.Set(X + 1, Y + 1, O);
                c.Set(X - 1, Y - 1, O); c.Set(X + 1, Y - 1, O);
                return;
            }
            if (s < 0.25f) { c.Rect(X - 1, Y - 1, 2, 2, O); return; }
            if (s < 0.55f) { c.Rect(X - 1, Y, 3, 1, O); return; }
            if (s < 0.85f)
            {
                // '><' : 눈을 꽉 감음 (중앙 쪽이 뾰족)
                c.Set(X + dir, Y, O);
                c.Set(X, Y + 1, O); c.Set(X, Y - 1, O);
                c.Set(X - dir, Y + 2, O); c.Set(X - dir, Y - 2, O);
                return;
            }
            // 눈알이 튀어나옴 (좌우 크기가 다름)
            int rr = side < 0 ? 3 : 2;
            c.Disk(X, Y, rr + 1, O);
            c.Disk(X, Y, rr, White);
            int px = X + Mathf.RoundToInt(Mathf.Sin(f.time * 20f + side) * 1f);
            int py = Y + Mathf.RoundToInt(Mathf.Cos(f.time * 17f) * 1f);
            c.Set(px, py, O);
            if (rr >= 3) c.Set(px + 1, py, O);
        }

        static void Mouth(PixelCanvas c, int X, int my, int irx, float s, FaceState f)
        {
            if (f.hurt)
            {
                for (int k = -3; k <= 3; k++) c.Set(X + k, my + (Mathf.Abs(k) % 2 == 0 ? 1 : 0), O);   // 울렁이는 입
                return;
            }
            if (f.fail)
            {
                c.Rect(X - 2, my, 5, 1, O);
                c.Rect(X + 1, my - 3, 3, 3, O);
                c.Rect(X + 2, my - 3, 1, 3, Tongue);
                c.Rect(X + 1, my - 2, 1, 2, Tongue);
                return;
            }
            if (s < 0.25f) { c.Rect(X - 2, my, 5, 1, O); return; }
            if (s < 0.55f)
            {
                // 이 악물기
                c.Rect(X - 3, my - 1, 7, 3, O);
                c.Rect(X - 2, my, 5, 1, White);
                c.Set(X, my, O);
                return;
            }
            if (s < 0.85f)
            {
                // 입 쩍
                int hw = Mathf.Max(3, Mathf.RoundToInt(irx * 0.5f));
                c.Rect(X - hw - 1, my - 3, 2 * hw + 3, 7, O);
                c.Rect(X - hw, my - 2, 2 * hw + 1, 5, MouthIn);
                c.Rect(X - hw, my + 1, 2 * hw + 1, 2, White);     // 윗니
                c.Rect(X - 2, my - 2, 5, 2, Tongue);              // 혀
                return;
            }
            // 극한: 입이 얼굴 반만 하고 혀가 늘어짐
            {
                int hw = Mathf.Max(4, Mathf.RoundToInt(irx * 0.68f));
                int wob = Mathf.RoundToInt(Mathf.Sin(f.time * 14f) * 1.5f);
                c.Rect(X - hw - 1, my - 4, 2 * hw + 3, 9, O);
                c.Rect(X - hw, my - 3, 2 * hw + 1, 7, MouthIn);
                c.Rect(X - hw, my + 2, 2 * hw + 1, 2, White);     // 윗니
                c.Rect(X - hw + 1, my - 3, 2 * hw - 1, 1, White); // 아랫니
                c.Rect(X - 2 + wob, my - 7, 5, 6, O);             // 늘어진 혀
                c.Rect(X - 1 + wob, my - 6, 3, 5, Tongue);
                c.Set(X + wob, my - 5, new Color32(200, 70, 100, 255));
            }
        }
    }
}
