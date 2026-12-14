using UnityEngine;

namespace IronPixel
{
    public struct LifterView
    {
        public Pose pose;
        public float param;   // 0~1 동작 진행도 (벤치/스쿼트/데드: 1=바닥, 컬: 1=올림)
        public float weight;
        public float[] stat;
        public float fatigue; // 0~100
        public bool strain;   // 얼굴 빨개짐
        public bool hurt;     // 부상 연출
        public float time;
        public int x;
    }

    /// <summary>헬스장 배경과 캐릭터를 픽셀로 그린다. 별도 이미지 에셋 없음.</summary>
    public static class PixelArt
    {
        public const int W = 160, H = 90, Floor = 16;

        static readonly Color32 Outline = new Color32(28, 22, 30, 255);
        static readonly Color32 Skin = new Color32(238, 184, 140, 255);
        static readonly Color32 SkinShade = new Color32(206, 146, 108, 255);
        static readonly Color32 StrainSkin = new Color32(236, 112, 100, 255);
        static readonly Color32 HurtSkin = new Color32(255, 70, 70, 255);
        static readonly Color32 Shirt = new Color32(214, 64, 64, 255);
        static readonly Color32 Shorts = new Color32(44, 52, 86, 255);
        static readonly Color32 Hair = new Color32(58, 38, 28, 255);
        static readonly Color32 Band = new Color32(245, 245, 245, 255);
        static readonly Color32 Shoe = new Color32(36, 36, 44, 255);
        static readonly Color32 Metal = new Color32(150, 152, 166, 255);
        static readonly Color32 MetalDark = new Color32(96, 98, 112, 255);
        static readonly Color32 Sweat = new Color32(150, 210, 255, 255);

        // 신체 길이 (픽셀)
        const float ShinL = 11f, ThighL = 11f, TorsoL = 14f, UArmL = 8f, FArmL = 8f;

        static Color32 C(int r, int g, int b) { return new Color32((byte)r, (byte)g, (byte)b, 255); }

        // ───────────────────────── 배경 ─────────────────────────
        public static void DrawGym(PixelCanvas c)
        {
            // 벽 (위로 갈수록 어둡게)
            for (int y = Floor; y < H; y++)
            {
                float k = (y - Floor) / (float)(H - Floor);
                c.Rect(0, y, W, 1, Color32.Lerp(C(70, 62, 88), C(42, 36, 56), k));
            }
            // 징두리 판넬
            c.Rect(0, Floor, W, 10, C(54, 48, 68));
            c.Rect(0, Floor + 10, W, 1, C(92, 82, 112));
            for (int x = 8; x < W; x += 24) c.Rect(x, Floor, 1, 10, C(44, 38, 56));

            // 나무 바닥
            for (int y = 0; y < Floor; y++)
            {
                int band = y / 4;
                int off = (band * 7) % 20;
                for (int x = 0; x < W; x++)
                {
                    Color32 col = (y % 4 == 3) ? C(92, 64, 42) : C(120, 86, 58);
                    if ((x + off) % 20 == 0) col = C(92, 64, 42);
                    c.Set(x, y, col);
                }
            }
            c.Rect(0, Floor - 1, W, 1, C(150, 110, 74));

            // 고무 매트
            c.Rect(42, 2, 76, Floor - 3, C(40, 40, 48));
            c.Rect(42, Floor - 2, 76, 1, C(64, 64, 74));

            // 거울
            int mx0 = 48, mx1 = 112, my0 = Floor + 13, my1 = 80;
            c.Rect(mx0 - 1, my0 - 1, mx1 - mx0 + 2, my1 - my0 + 2, C(168, 168, 184));
            c.Rect(mx0, my0, mx1 - mx0, my1 - my0, C(104, 132, 160));
            for (int i = 0; i < 3; i++)
                for (int k = 0; k < 40; k++)
                {
                    int x = mx0 + 8 + i * 4 + k, y = my0 + 6 + k;
                    if (x < mx1 && y < my1) c.Set(x, y, C(132, 162, 190));
                }

            // 창문
            c.Rect(5, 44, 26, 32, C(200, 190, 170));
            c.Rect(6, 45, 24, 30, C(120, 180, 230));
            c.Rect(10, 66, 7, 2, C(240, 248, 255));
            c.Rect(11, 68, 4, 1, C(240, 248, 255));
            c.Rect(22, 52, 5, 2, C(240, 248, 255));
            c.Rect(17, 45, 1, 30, C(200, 190, 170));
            c.Rect(6, 59, 24, 1, C(200, 190, 170));

            // 천장 조명
            int[] lamps = { 28, 80, 132 };
            foreach (int lx in lamps)
            {
                c.Rect(lx - 9, 87, 18, 3, C(78, 72, 92));
                c.Rect(lx - 7, 85, 14, 2, C(255, 236, 170));
                c.Rect(lx - 10, 83, 20, 2, new Color32(255, 236, 170, 40));
            }

            // 덤벨 랙 (오른쪽)
            int rx = 122;
            c.Rect(rx, Floor, 2, 18, MetalDark);
            c.Rect(rx + 32, Floor, 2, 18, MetalDark);
            c.Rect(rx, Floor + 6, 34, 2, Metal);
            c.Rect(rx, Floor + 14, 34, 2, Metal);
            Color32[] dbCols = { C(60, 110, 200), C(70, 160, 80), C(220, 190, 60), C(200, 60, 60) };
            for (int i = 0; i < 4; i++)
            {
                int x = rx + 3 + i * 8;
                for (int s = 0; s < 2; s++)
                {
                    int y = Floor + 8 + s * 8;
                    c.Rect(x, y, 2, 3, dbCols[i]);
                    c.Rect(x + 4, y, 2, 3, dbCols[i]);
                    c.Rect(x + 2, y + 1, 2, 1, Metal);
                }
            }

            // 원판 거치대 (왼쪽 바닥)
            c.Rect(34, Floor, 2, 14, MetalDark);
            c.Disk(35, Floor + 6, 6, Outline);
            c.Disk(35, Floor + 6, 5, C(200, 60, 60));
            c.Disk(35, Floor + 6, 2, C(140, 40, 40));
            c.Disk(35, Floor + 6, 0, Metal);

            // 포스터 (덤벨 그림)
            c.Rect(126, 48, 24, 30, C(230, 200, 90));
            c.Rect(127, 49, 22, 28, C(244, 220, 120));
            c.Rect(131, 62, 14, 2, Outline);
            c.Rect(129, 59, 3, 8, Outline);
            c.Rect(144, 59, 3, 8, Outline);
            c.Rect(130, 70, 16, 2, C(200, 60, 60));
            c.Rect(130, 54, 16, 2, C(200, 60, 60));
        }

        // ───────────────────────── 캐릭터 ─────────────────────────
        static Vector2 Dir(float deg)
        {
            float r = deg * Mathf.Deg2Rad;
            return new Vector2(Mathf.Sin(r), Mathf.Cos(r));
        }

        /// <summary>2관절 IK: 어깨-손 사이 팔꿈치 위치. pref 방향으로 굽힌다.</summary>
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

        static int PlateRadius(float w, Pose pose)
        {
            if (pose == Pose.Curl) return w <= 10f ? 1 : Mathf.Clamp(2 + Mathf.FloorToInt((w - 10f) / 15f), 2, 4);
            return w <= 20f ? 1 : Mathf.Clamp(4 + Mathf.FloorToInt((w - 20f) / 40f), 4, 7);
        }

        static Color32 PlateColor(float w)
        {
            if (w < 60f) return C(60, 110, 200);
            if (w < 100f) return C(70, 160, 80);
            if (w < 140f) return C(220, 190, 60);
            return C(200, 50, 50);
        }

        static void Limb(PixelCanvas c, Vector2 a, Vector2 b, int r, Color32 fill)
        {
            c.Line(a, b, r + 1, Outline);
            c.Line(a, b, r, fill);
        }

        public static void DrawLifter(PixelCanvas c, LifterView v)
        {
            float t = Mathf.Clamp01(v.param);
            t = t * t * (3f - 2f * t);

            // 근육이 크면 실제로 굵어진다
            float chest = v.stat[Muscle.Chest], back = v.stat[Muscle.Back];
            float legs = v.stat[Muscle.Legs], arms = v.stat[Muscle.Arms];
            int armR = Mathf.Clamp(1 + Mathf.FloorToInt(arms / 45f), 1, 3);
            int torsoR = Mathf.Clamp(3 + Mathf.FloorToInt(((chest + back) * 0.5f - 30f) / 50f), 3, 5);
            int legR = Mathf.Clamp(2 + Mathf.FloorToInt((legs - 45f) / 60f), 2, 3);

            float xOff = v.hurt ? (Mathf.Sin(v.time * 60f) > 0f ? 1f : -1f) : 0f;
            Vector2 ankle = new Vector2(v.x + xOff, Floor + 2);
            Vector2 knee, hip, shoulder, head, hand, elbow;
            Vector2 bar = Vector2.zero;
            bool hasBar = v.pose != Pose.Idle;
            bool lying = false;
            float neck = 4f + torsoR - 3;

            switch (v.pose)
            {
                case Pose.Bench:
                {
                    lying = true;
                    float by = Floor + 9;
                    hip = new Vector2(ankle.x - 6, by + 3);
                    shoulder = new Vector2(ankle.x + 6, by + 3);
                    head = shoulder + new Vector2(neck + 1, 1);
                    knee = new Vector2(ankle.x - 14, by + 6);
                    ankle = new Vector2(ankle.x - 17, Floor + 2);
                    hand = shoulder + new Vector2(0, Mathf.Lerp(15.5f, 5f, t));
                    bar = hand;
                    elbow = Elbow(shoulder, hand, UArmL, FArmL, new Vector2(-1f, -0.4f));

                    // 벤치 + 랙
                    int bx = Mathf.RoundToInt(shoulder.x - 6);
                    c.Rect(bx + 15, Floor, 2, 22, MetalDark);
                    c.Rect(bx + 12, Floor + 20, 5, 1, MetalDark);
                    c.Rect(bx - 8, Floor, 2, (int)by - Floor - 2, MetalDark);
                    c.Rect(bx + 9, Floor, 2, (int)by - Floor - 2, MetalDark);
                    c.Rect(bx - 11, (int)by - 3, 25, 4, Outline);
                    c.Rect(bx - 10, (int)by - 2, 23, 2, C(70, 70, 82));
                    break;
                }
                case Pose.Squat:
                    knee = ankle + Dir(35f * t) * ShinL;
                    hip = knee + Dir(-95f * t) * ThighL;
                    shoulder = hip + Dir(40f * t) * TorsoL;
                    head = shoulder + Dir(40f * t * 0.6f) * neck;
                    bar = shoulder + new Vector2(-3f, 1.5f);
                    hand = bar + new Vector2(1f, 0f);
                    elbow = Elbow(shoulder, hand, UArmL, FArmL, new Vector2(-0.3f, -1f));
                    break;
                case Pose.Deadlift:
                    knee = ankle + Dir(22f * t) * ShinL;
                    hip = knee + Dir(-62f * t) * ThighL;
                    shoulder = hip + Dir(68f * t) * TorsoL;
                    head = shoulder + Dir(68f * t * 0.7f) * neck;
                    hand = shoulder + new Vector2(0f, -15f);
                    bar = hand;
                    elbow = Elbow(shoulder, hand, UArmL, FArmL, new Vector2(-1f, 0f));
                    break;
                case Pose.Curl:
                    knee = ankle + Dir(0) * ShinL;
                    hip = knee + Dir(0) * ThighL;
                    shoulder = hip + Dir(-4f * t) * TorsoL;
                    head = shoulder + Dir(0) * neck;
                    elbow = shoulder + new Vector2(0.5f, -UArmL);
                    hand = elbow + Dir(Mathf.Lerp(178f, 25f, t)) * FArmL;
                    bar = hand;
                    break;
                default: // Idle: 숨쉬기 + 가끔 이두 자랑
                {
                    knee = ankle + Dir(0) * ShinL;
                    hip = knee + Dir(0) * ThighL;
                    float breath = Mathf.Sin(v.time * 2.5f) > 0.3f ? 1f : 0f;
                    shoulder = hip + Dir(0) * TorsoL + new Vector2(0, breath);
                    head = shoulder + Dir(0) * neck;
                    bool flex = (v.time % 7f) > 5.2f;
                    if (flex)
                    {
                        hand = shoulder + new Vector2(7.5f, 7.5f);
                        elbow = Elbow(shoulder, hand, UArmL, FArmL, new Vector2(1f, -1f));
                    }
                    else
                    {
                        hand = shoulder + new Vector2(1.5f, -15f);
                        elbow = Elbow(shoulder, hand, UArmL, FArmL, new Vector2(-1f, 0f));
                    }
                    break;
                }
            }

            Color32 skin = v.hurt && Mathf.Sin(v.time * 30f) > 0f ? HurtSkin : Skin;
            Color32 face = v.hurt ? skin : (v.strain ? StrainSkin : Skin);

            int plateStage = v.pose == Pose.Bench ? 0 : (v.pose == Pose.Curl ? 2 : 1);
            if (hasBar && plateStage == 0) DrawPlate(c, bar, v.weight, v.pose);

            // 2) 다리
            int shinR = Mathf.Max(1, legR - 1);
            c.Rect(Mathf.RoundToInt(ankle.x) - 2, Floor - 1, 7, 4, Outline);
            Limb(c, ankle, knee, shinR, skin);
            Limb(c, knee, hip, legR, Shorts);
            c.Rect(Mathf.RoundToInt(ankle.x) - 1, Floor, 5, 2, Shoe);

            // 3) 몸통 (나시) + 반바지 허리
            Vector2 up = (shoulder - hip).normalized;
            c.Line(hip, shoulder, torsoR + 1, Outline);
            c.Line(hip, shoulder, torsoR, Shirt);
            c.Line(hip, hip + up * 2f, torsoR, Shorts);
            c.Line(shoulder, head, 2, Outline);
            c.Line(shoulder, head, 1, face);

            // 4) 머리
            DrawHead(c, head, face, lying);

            if (hasBar && plateStage == 1) DrawPlate(c, bar, v.weight, v.pose);

            // 5) 팔 (어깨 근육 → 상완 → 전완)
            c.Disk(shoulder.x, shoulder.y, armR + 2, Outline);
            Limb(c, shoulder, elbow, armR, skin);
            Limb(c, elbow, hand, Mathf.Max(1, armR - (armR >= 3 ? 1 : 0)), skin);
            c.Disk(shoulder.x, shoulder.y, armR + 1, skin);
            c.Disk(elbow.x, elbow.y - 1, Mathf.Max(0, armR - 1), SkinShade);
            c.Disk(hand.x, hand.y, 1, Outline);
            c.Disk(hand.x, hand.y, 0, skin);

            if (hasBar && plateStage == 2) DrawPlate(c, bar, v.weight, v.pose);

            // 6) 땀 / 느낌표
            if (v.fatigue > 45f || v.strain)
            {
                float fall = (v.time * 14f) % 7f;
                int dir = lying ? 1 : -1;
                c.Set(Mathf.RoundToInt(head.x + 5 * dir), Mathf.RoundToInt(head.y + 2 - fall), Sweat);
                c.Set(Mathf.RoundToInt(head.x - 4), Mathf.RoundToInt(head.y + 4 - ((fall + 3f) % 7f)), Sweat);
            }
            if (v.hurt)
            {
                int ex = Mathf.RoundToInt(head.x), ey = Mathf.RoundToInt(head.y) + 7;
                c.Rect(ex - 1, ey + 1, 3, 6, Outline);
                c.Rect(ex, ey + 2, 1, 4, C(255, 60, 60));
                c.Rect(ex - 1, ey - 2, 3, 3, Outline);
                c.Set(ex, ey - 1, C(255, 60, 60));
            }
        }

        static void DrawPlate(PixelCanvas c, Vector2 bar, float weight, Pose pose)
        {
            int pr = PlateRadius(weight, pose);
            Color32 pc = PlateColor(weight);
            if (pr >= 2)
            {
                c.Disk(bar.x, bar.y, pr + 1, Outline);
                c.Disk(bar.x, bar.y, pr, pc);
                if (pr >= 4) c.Disk(bar.x, bar.y, pr - 2, Color32.Lerp(pc, Outline, 0.35f));
            }
            c.Disk(bar.x, bar.y, 1, Outline);
            c.Disk(bar.x, bar.y, 0, Metal);
        }

        static void DrawHead(PixelCanvas c, Vector2 h, Color32 face, bool lying)
        {
            c.Disk(h.x, h.y, 5, Outline);
            int hx = Mathf.RoundToInt(h.x), hy = Mathf.RoundToInt(h.y);
            for (int dy = -4; dy <= 4; dy++)
                for (int dx = -4; dx <= 4; dx++)
                {
                    if (dx * dx + dy * dy > 20) continue;
                    // 누우면 머리 꼭대기가 +x, 얼굴이 +y 방향
                    int u = lying ? dy : dx;   // 얼굴 앞쪽 = +u
                    int w = lying ? dx : dy;   // 머리 위쪽 = +w
                    bool hair = (w >= 1 && u <= 1) || w >= 3 || (u <= -2 && w >= -1);
                    Color32 col = hair ? Hair : face;
                    if (w == 2) col = Band;
                    c.Set(hx + dx, hy + dy, col);
                }
            if (lying) c.Set(hx + 1, hy + 2, Outline);
            else c.Set(hx + 2, hy + 1, Outline);
        }
    }
}
