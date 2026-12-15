using UnityEngine;

namespace IronPixel
{
    public struct BenchView
    {
        public float barAngle;   // 도: +면 오른쪽 끝이 내려감
        public float height;     // 0 = 가슴 위, 1 = 팔 쭉 편 상태 (카메라에 가까움)
        public float weight;
        public float[] stat;
        public FaceState face;
        public float time;
        public bool hurt;
    }

    /// <summary>벤치프레스를 머리 위쪽에서 내려다본 장면. 160x90 캔버스, y는 위로 증가.</summary>
    public static class BenchArt
    {
        public const float CX = 80f;
        const float HeadY = 56f, ShoulderY = 42f;

        static readonly Color32 O = new Color32(28, 22, 30, 255);
        static readonly Color32 Skin = new Color32(238, 184, 140, 255);
        static readonly Color32 SkinShade = new Color32(206, 146, 108, 255);
        static readonly Color32 HurtSkin = new Color32(255, 70, 70, 255);
        static readonly Color32 Shirt = new Color32(214, 64, 64, 255);
        static readonly Color32 ShirtDark = new Color32(168, 44, 50, 255);
        static readonly Color32 Shorts = new Color32(44, 52, 86, 255);
        static readonly Color32 Shoe = new Color32(36, 36, 44, 255);
        static readonly Color32 Metal = new Color32(176, 178, 192, 255);
        static readonly Color32 MetalDark = new Color32(96, 98, 112, 255);
        static readonly Color32 Pad = new Color32(76, 76, 92, 255);
        static readonly Color32 PadLight = new Color32(104, 104, 124, 255);

        static Color32 C(int r, int g, int b) { return new Color32((byte)r, (byte)g, (byte)b, 255); }

        // ───────────────────────── 기하 ─────────────────────────
        /// <summary>바의 중심·방향·반길이·원근 배율 (캔버스 좌표).</summary>
        public static void Geometry(float angleDeg, float height, out Vector2 center, out Vector2 dir, out float half, out float scale)
        {
            scale = 1f + 0.28f * height;
            center = new Vector2(CX, Mathf.Lerp(31f, 40f, height));
            float a = angleDeg * Mathf.Deg2Rad;
            dir = new Vector2(Mathf.Cos(a), -Mathf.Sin(a));
            half = 30f * scale;
        }

        /// <summary>바 양 끝의 화면 좌표 (가상 960x540, 원점 왼쪽 위).</summary>
        public static void EndsVirtual(float angleDeg, float height, out Vector2 left, out Vector2 right)
        {
            Vector2 c, d; float h, sc;
            Geometry(angleDeg, height, out c, out d, out h, out sc);
            Vector2 l = c - d * h, r = c + d * h;
            left = new Vector2((l.x + 0.5f) * 6f, 540f - (l.y + 0.5f) * 6f);
            right = new Vector2((r.x + 0.5f) * 6f, 540f - (r.y + 0.5f) * 6f);
        }

        static Vector2 Elbow(Vector2 s, Vector2 h, float l1, float l2, Vector2 pref)
        {
            Vector2 d = h - s;
            float dist = d.magnitude;
            if (dist < 0.001f) return s + pref.normalized * l1;
            dist = Mathf.Min(dist, l1 + l2 - 0.001f);
            Vector2 n = d.normalized;
            float a = (l1 * l1 - l2 * l2 + dist * dist) / (2f * dist);
            float hgt = Mathf.Sqrt(Mathf.Max(0f, l1 * l1 - a * a));
            Vector2 perp = new Vector2(-n.y, n.x);
            Vector2 e1 = s + n * a + perp * hgt;
            Vector2 e2 = s + n * a - perp * hgt;
            return Vector2.Dot(e1 - s, pref) >= Vector2.Dot(e2 - s, pref) ? e1 : e2;
        }

        static void Limb(PixelCanvas c, Vector2 a, Vector2 b, int r, Color32 fill)
        {
            c.Line(a, b, r + 1, O);
            c.Line(a, b, r, fill);
        }

        // ───────────────────────── 배경 ─────────────────────────
        public static void DrawBackground(PixelCanvas c)
        {
            // 나무 바닥 (위에서 본 세로 판자)
            for (int x = 0; x < c.W; x++)
            {
                int plank = x / 10;
                for (int y = 0; y < c.H; y++)
                {
                    Color32 col = ((plank + (y / 23)) % 2 == 0) ? C(120, 86, 58) : C(110, 78, 52);
                    if (x % 10 == 0) col = C(88, 60, 40);
                    if (((x * 7 + y * 13 + plank * 5) % 97) == 0) col = C(98, 68, 46);
                    c.Set(x, y, col);
                }
            }

            // 고무 매트
            c.Rect(22, 0, 116, c.H, C(40, 40, 48));
            c.Rect(22, 0, 1, c.H, C(70, 70, 82));
            c.Rect(137, 0, 1, c.H, C(26, 26, 32));
            for (int y = 3; y < c.H; y += 8) c.Rect(24, y, 112, 1, C(46, 46, 56));

            // 파워랙 (위에서 본 케이지)
            int px0 = (int)CX - 50, px1 = (int)CX + 44;
            c.Rect(px0 - 1, 13, 9, 51, O);
            c.Rect(px1 - 1, 13, 9, 51, O);
            c.Rect(px0, 14, 7, 49, MetalDark);
            c.Rect(px1, 14, 7, 49, MetalDark);
            c.Rect(px0 + 1, 14, 2, 49, C(128, 130, 146));
            c.Rect(px1 + 1, 14, 2, 49, C(128, 130, 146));
            c.Rect(px0 + 7, 13, px1 - px0 - 7, 4, O);
            c.Rect(px0 + 7, 14, px1 - px0 - 7, 2, MetalDark);
            c.Rect(px0 + 7, 60, px1 - px0 - 7, 4, O);
            c.Rect(px0 + 7, 61, px1 - px0 - 7, 2, MetalDark);

            // 벤치 (패드)
            c.Rect((int)CX - 11, 4, 23, 62, O);
            c.Rect((int)CX - 10, 5, 21, 60, Pad);
            c.Rect((int)CX - 10, 5, 3, 60, PadLight);
            c.Rect((int)CX - 10, 36, 21, 1, C(60, 60, 74));   // 패드 이음새

            // 소품: 바닥에 굴러다니는 원판, 수건
            c.Disk(12, 12, 6, O); c.Disk(12, 12, 5, C(70, 160, 80)); c.Disk(12, 12, 2, C(40, 100, 50)); c.Disk(12, 12, 0, Metal);
            c.Rect(146, 14, 9, 12, C(236, 236, 240));
            c.Rect(146, 14, 9, 1, C(180, 180, 192));
            c.Rect(146, 20, 9, 1, C(180, 180, 192));
        }

        // ───────────────────────── 캐릭터 + 바 ─────────────────────────
        public static void DrawLifter(PixelCanvas c, BenchView v)
        {
            float chest = v.stat[Muscle.Chest], back = v.stat[Muscle.Back], arms = v.stat[Muscle.Arms], legs = v.stat[Muscle.Legs];
            int armR = Mathf.Clamp(1 + Mathf.FloorToInt(arms / 45f), 1, 3);
            int legR = Mathf.Clamp(2 + Mathf.FloorToInt((legs - 45f) / 60f), 2, 3);
            int extra = Mathf.Clamp(Mathf.FloorToInt(((chest + back) * 0.5f - 30f) / 50f), 0, 2);
            float sw = 14f + extra;                     // 어깨 반폭
            float waist = 8f + extra * 0.5f;

            float h = Mathf.Clamp01(v.height);
            Color32 skin = v.hurt && Mathf.Sin(v.time * 30f) > 0f ? HurtSkin : Skin;
            int cx = (int)CX;

            // 다리 (벤치 아래로 내려옴)
            for (int side = -1; side <= 1; side += 2)
            {
                Vector2 hip = new Vector2(cx + side * 5f, 13f), foot = new Vector2(cx + side * 10f, 1f);
                Limb(c, hip, foot, legR, Shorts);
                c.Rect(cx + side * 10 - 3, 0, 7, 3, O);
                c.Rect(cx + side * 10 - 2, 0, 5, 2, Shoe);
            }

            // 몸통 (나시) — 어깨는 넓고 허리는 좁은 역삼각형
            for (int y = 12; y <= 46; y++)
            {
                float k = Mathf.Clamp01((y - 12) / 30f);
                float hw = Mathf.Lerp(waist, sw, Mathf.Pow(k, 0.75f));
                if (y > 42) hw -= (y - 42) * 1.6f;
                int ihw = Mathf.Max(2, Mathf.RoundToInt(hw));
                c.Rect(cx - ihw - 1, y, 1, 1, O);
                c.Rect(cx + ihw + 1, y, 1, 1, O);
                Color32 col = y <= 20 ? Shorts : Shirt;
                c.Rect(cx - ihw, y, 2 * ihw + 1, 1, col);
                if (y > 20 && y < 40) { c.Set(cx - ihw + 1, y, ShirtDark); c.Set(cx + ihw - 1, y, ShirtDark); }
            }
            c.Rect(cx, 24, 1, 14, ShirtDark);                       // 가슴골
            c.Rect(cx - 5, 30, 4, 1, ShirtDark); c.Rect(cx + 2, 30, 4, 1, ShirtDark);

            // 목 + 머리(얼굴)
            c.Rect(cx - 3, 42, 7, 9, O);
            c.Rect(cx - 2, 42, 5, 9, skin);
            FaceArt.Draw(c, CX, HeadY, 10f, v.face);

            // 바 위치
            Vector2 center, dir; float half, scale;
            Geometry(v.barAngle, h, out center, out dir, out half, out scale);
            Vector2 eL = center - dir * half, eR = center + dir * half;
            float grip = 17.5f * scale;
            Vector2 handL = center - dir * grip, handR = center + dir * grip;

            // 팔 (어깨 → 팔꿈치 → 손). 쭉 펼수록 짧아 보인다
            float seg = Mathf.Lerp(9f, 6f, h);
            for (int side = -1; side <= 1; side += 2)
            {
                Vector2 sh = new Vector2(cx + side * sw, ShoulderY - 1f);
                Vector2 hand = side < 0 ? handL : handR;
                Vector2 el = Elbow(sh, hand, seg, seg, new Vector2(side, -0.35f));
                c.Disk(sh.x, sh.y, armR + 2, O);
                Limb(c, sh, el, armR, skin);
                Limb(c, el, hand, Mathf.Max(1, armR - (armR >= 3 ? 1 : 0)), skin);
                c.Disk(sh.x, sh.y, armR + 1, skin);
                c.Disk(el.x, el.y - 1, Mathf.Max(0, armR - 1), SkinShade);
            }

            // 바 그림자 (가까울수록 가슴에서 멀어진다)
            Vector2 off = new Vector2(-2f * h, -5f * h);
            c.Line(eL + off, eR + off, 2, new Color32(0, 0, 0, 22));

            // 원판 (겹쳐 쌓인 덩어리로 그린다)
            int n = Mathf.Clamp(1 + Mathf.FloorToInt(v.weight / 45f), 1, 4);
            float ph = Mathf.Clamp(4f + v.weight / 25f, 4f, 10f) * scale;
            int pr = 1 + n / 2;                               // 쌓인 두께의 절반
            Vector2 perp = new Vector2(-dir.y, dir.x);
            Color32 pc = PlateColor(v.weight);
            for (int side = -1; side <= 1; side += 2)
            {
                Vector2 end = center + dir * (half * side);
                Vector2 p = end - dir * (side * (1.5f + pr + 0.5f) * scale);
                Vector2 a = p - perp * ph, b = p + perp * ph;
                c.Line(a, b, pr + 1, O);
                c.Line(a, b, pr, pc);
                Vector2 outer = p + dir * (side * (pr - 0.5f));
                c.Line(outer - perp * (ph - 1.5f), outer + perp * (ph - 1.5f), 0, Color32.Lerp(pc, new Color32(255, 255, 255, 255), 0.35f));
            }

            // 바
            c.Line(eL, eR, 2, O);
            c.Line(eL, eR, 1, Metal);
            c.Disk(eL.x, eL.y, 1, MetalDark);
            c.Disk(eR.x, eR.y, 1, MetalDark);

            // 주먹 (바 위에)
            c.Disk(handL.x, handL.y, 3, O); c.Disk(handL.x, handL.y, 2, skin);
            c.Disk(handR.x, handR.y, 3, O); c.Disk(handR.x, handR.y, 2, skin);
            c.Set(Mathf.RoundToInt(handL.x), Mathf.RoundToInt(handL.y) + 1, SkinShade);
            c.Set(Mathf.RoundToInt(handR.x), Mathf.RoundToInt(handR.y) + 1, SkinShade);
        }

        static Color32 PlateColor(float w)
        {
            if (w < 60f) return C(60, 110, 200);
            if (w < 100f) return C(70, 160, 80);
            if (w < 140f) return C(220, 190, 60);
            return C(200, 50, 50);
        }
    }
}
