using System.Collections.Generic;
using UnityEngine;

namespace IronPixel
{
    /// <summary>
    /// 벤치프레스 미니게임: 위에서 내려다본 화면 + 폰 기울기로 바 균형 + 줄어드는 원 터치.
    /// 난이도는 kg 가 아니라 '내 한계 대비 비율(curR)'로 정해서 아무리 무거워져도 긴장감이 같다.
    /// </summary>
    public partial class GymGame
    {
        bool Bench { get { return Ex.pose == Pose.Bench; } }

        const string InvertKey = "IronPixel.InvertTilt";
        const float MaxBarAngle = 35f;     // 바 기울기 표시 한계(도)
        const float TiltRange = 18f;       // 폰을 이만큼 돌리면 입력 최대 (너무 크면 폰이 세로로 바뀐다)
        const float TiltGain = 24f;        // 입력 최대일 때 바가 기울어지는 각도

        static readonly Rect BenchStopRect = new Rect(790, 58, 160, 38);
        static readonly Rect BenchMeterRect = new Rect(250, 484, 460, 30);

        struct Ring
        {
            public int side;        // 0 왼쪽 손, 1 오른쪽 손
            public float spawnT, hitT;
            public bool done;
            public Grade grade;
            public float doneClock;
        }

        readonly List<Ring> rings = new List<Ring>();
        float benchT, approachT;
        float winP, winG, winS, band;
        float distA, distP1, distP2, barRamp;
        float barAngle, tiltIn, keyTilt, dragTilt;
        float repT, outT, slipT;
        float benchHeight = 1f;
        bool invertTilt;
        Texture2D ringTex, discTex;

        // ───────────────────────── 시작 ─────────────────────────
        void BenchStartSet()
        {
            TiltSensor.Calibrate();          // 지금 든 자세가 기준(수평)
            barRamp = 0f;
            barAngle = 0f;
            distP1 = Random.Range(0f, 6.28f);
            distP2 = Random.Range(0f, 6.28f);
            keyTilt = dragTilt = 0f;
        }

        void BenchStartRep()
        {
            float k01 = Mathf.Clamp01(curR / 1.2f);
            approachT = Mathf.Lerp(1.45f, 0.8f, k01);
            float k = Mathf.Lerp(1.15f, 0.8f, k01);
            if (curOver > 0f || s.energy < 10f) k *= 0.8f;
            winP = 0.085f * k; winG = 0.16f * k; winS = 0.26f * k;
            band = Mathf.Lerp(11f, 4.5f, Mathf.Clamp01(curR / 1.1f));
            distA = Mathf.Lerp(3f, 15f, k01) * (1f + 0.3f * FatigueOf(Ex) / 100f) * (curOver > 0f ? 1.25f : 1f);

            rings.Clear();
            int first = Random.value < 0.5f ? 0 : 1;
            rings.Add(new Ring { side = first, spawnT = 0f, hitT = approachT });
            if (curR > 0.75f)   // 무거우면 반대쪽 손 원이 연달아 나온다
            {
                float gap = Mathf.Lerp(0.65f, 0.4f, k01);
                rings.Add(new Ring { side = 1 - first, spawnT = gap, hitT = approachT + gap });
            }
            benchT = 0f; repT = 0f; outT = 0f; slipT = 0f;
        }

        // ───────────────────────── 균형 (매 프레임) ─────────────────────────
        void BenchBar(float dt)
        {
            // 입력: 폰 기울기 + 키보드(A/D, ←/→) + 센서가 없을 때 아래 막대 드래그
            float keyDir = 0f;
            if (Input.GetKey(KeyCode.A) || Input.GetKey(KeyCode.LeftArrow)) keyDir -= 1f;
            if (Input.GetKey(KeyCode.D) || Input.GetKey(KeyCode.RightArrow)) keyDir += 1f;
            keyTilt = Mathf.MoveTowards(keyTilt, keyDir, dt * 3f);

            bool sensor = TiltSensor.Active;
            float sensorTilt = sensor ? Mathf.Clamp(TiltSensor.Relative() / TiltRange, -1f, 1f) * (invertTilt ? -1f : 1f) : 0f;

            float drag = 0f;
            if (!sensor && Input.GetMouseButton(0))
            {
                Vector2 v = ToVirtual(Input.mousePosition);
                if (v.y > 430f) drag = Mathf.Clamp((v.x - (BenchMeterRect.x + BenchMeterRect.width * 0.5f)) / (BenchMeterRect.width * 0.5f), -1f, 1f);
                dragTilt = drag;
            }
            else dragTilt = Mathf.MoveTowards(dragTilt, 0f, dt * 4f);

            tiltIn = Mathf.Clamp(sensorTilt + keyTilt + dragTilt, -1f, 1f);

            // 바가 저절로 흔들린다 (무거울수록, 지칠수록 크게)
            barRamp = Mathf.Min(1f, barRamp + dt * 1.2f);
            float d = distA * barRamp * (0.62f * Mathf.Sin(1.13f * clock + distP1) + 0.38f * Mathf.Sin(2.41f * clock + distP2));
            float target = d + tiltIn * TiltGain;
            barAngle = Mathf.Lerp(barAngle, Mathf.Clamp(target, -MaxBarAngle, MaxBarAngle), 1f - Mathf.Exp(-12f * dt));

            if (phase == Phase.Gauge && benchT > 0.5f)
            {
                repT += dt;
                if (Mathf.Abs(barAngle) > band) outT += dt;
                if (Mathf.Abs(barAngle) > 30f) slipT += dt; else slipT = Mathf.Max(0f, slipT - dt);
            }
        }

        // ───────────────────────── 원 타이밍 ─────────────────────────
        void BenchUpdateRep(float dt)
        {
            benchT += dt;

            for (int i = 0; i < rings.Count; i++)
            {
                Ring g = rings[i];
                if (g.done) continue;
                if (benchT > g.hitT + winS)
                {
                    g.done = true; g.grade = Grade.Fail; g.doneClock = clock;
                    rings[i] = g;
                    Pop("놓쳤다!", new Color(1f, 0.3f, 0.3f));
                }
            }

            if (slipT > 0.8f)
            {
                BenchEnd(Grade.Fail);
                resultTitle = "바가 기울어서 미끄러졌다!";
                return;
            }
            BenchCheckDone();
        }

        void BenchCheckDone()
        {
            for (int i = 0; i < rings.Count; i++)
            {
                if (!rings[i].done) { if (HasFailedRing()) break; return; }
            }
            BenchResolve();
        }

        bool HasFailedRing()
        {
            for (int i = 0; i < rings.Count; i++) if (rings[i].done && rings[i].grade == Grade.Fail) return true;
            return false;
        }

        void BenchResolve()
        {
            Grade g = Grade.Perfect;
            for (int i = 0; i < rings.Count; i++) if ((int)rings[i].grade > (int)g) g = rings[i].grade;

            // 균형: 허용 범위를 벗어나 있던 시간 비율이 크면 자세 점수가 깎인다 (최대 '자세 무너짐'까지)
            if (g != Grade.Fail)
            {
                float f = repT > 0.3f ? outT / repT : 0f;
                int drop = f > 0.55f ? 2 : (f > 0.25f ? 1 : 0);
                int gi = Mathf.Min((int)Grade.Sloppy, (int)g + drop);
                if (gi > (int)g)
                {
                    g = (Grade)gi;
                    if (g == Grade.Sloppy) Pop("균형이 무너졌다!", new Color(1f, 0.55f, 0.2f));
                }
            }
            BenchEnd(g);
        }

        void BenchEnd(Grade g)
        {
            for (int i = 0; i < rings.Count; i++)
            {
                Ring r = rings[i];
                if (!r.done) { r.done = true; r.grade = Grade.Fail; r.doneClock = clock; rings[i] = r; }
            }
            ApplyRep(g);
        }

        void BenchTap(int side)
        {
            if (mode != Mode.Lifting || phase != Phase.Gauge || !Bench) return;
            int idx = -1;
            float best = 999f;
            for (int i = 0; i < rings.Count; i++)
            {
                Ring g = rings[i];
                if (g.done || g.side != side || benchT < g.spawnT) continue;
                float ad = Mathf.Abs(benchT - g.hitT);
                if (ad < best) { best = ad; idx = i; }
            }
            if (idx < 0) return;

            Ring r = rings[idx];
            float diff = benchT - r.hitT;          // 음수 = 너무 일찍
            if (diff < -0.6f) return;              // 아직 한참 남았으면 무시 (실수로 건드린 터치)

            float a = Mathf.Abs(diff);
            Grade gr = a <= winP ? Grade.Perfect : a <= winG ? Grade.Good : a <= winS ? Grade.Sloppy : Grade.Fail;
            r.done = true; r.grade = gr; r.doneClock = clock;
            rings[idx] = r;

            switch (gr)
            {
                case Grade.Perfect: Pop("PERFECT!", new Color(1f, 0.85f, 0.2f)); break;
                case Grade.Good: Pop("GOOD", new Color(0.4f, 1f, 0.4f)); break;
                case Grade.Sloppy: Pop(diff < 0f ? "조금 일렀다" : "조금 늦었다", new Color(1f, 0.55f, 0.2f)); break;
                default: Pop(diff < 0f ? "너무 일렀다!" : "너무 늦었다!", new Color(1f, 0.3f, 0.3f)); break;
            }
            BenchCheckDone();
        }

        /// <summary>Space: 가장 가까운 원을 친다 (PC용)</summary>
        void BenchTapNearest()
        {
            int idx = -1;
            float best = 999f;
            for (int i = 0; i < rings.Count; i++)
            {
                if (rings[i].done || benchT < rings[i].spawnT) continue;
                float ad = Mathf.Abs(benchT - rings[i].hitT);
                if (ad < best) { best = ad; idx = i; }
            }
            if (idx >= 0) BenchTap(rings[idx].side);
        }

        // ───────────────────────── 입력(터치·마우스·키) ─────────────────────────
        void BenchPollInput()
        {
            // 터치는 IMGUI 가 첫 손가락만 마우스로 바꿔 주므로, 두 엄지를 쓰려면 Input.touches 를 직접 읽는다.
            if (Input.touchCount > 0)
            {
                for (int i = 0; i < Input.touchCount; i++)
                {
                    Touch tc = Input.GetTouch(i);
                    if (tc.phase == TouchPhase.Began) BenchPointerDown(tc.position);
                }
            }
            else if (Input.GetMouseButtonDown(0)) BenchPointerDown(Input.mousePosition);

            if (Input.GetKeyDown(KeyCode.F)) BenchTap(0);
            if (Input.GetKeyDown(KeyCode.J)) BenchTap(1);
        }

        void BenchPointerDown(Vector2 screenPos)
        {
            Vector2 v = ToVirtual(screenPos);
            if (BenchStopRect.Contains(v)) return;   // '그만하기' 버튼은 원 터치로 세지 않는다
            if (v.y > 430f) return;                  // 아래 균형 막대 영역
            BenchTap(v.x < VW * 0.5f ? 0 : 1);       // 화면 왼쪽 절반 = 왼손 원, 오른쪽 절반 = 오른손 원
        }

        Vector2 ToVirtual(Vector2 screenPos)
        {
            float sc = Mathf.Min(Screen.width / VW, Screen.height / VH);
            float ox = (Screen.width - VW * sc) * 0.5f, oy = (Screen.height - VH * sc) * 0.5f;
            return new Vector2((screenPos.x - ox) / sc, (Screen.height - screenPos.y - oy) / sc);
        }

        // ───────────────────────── 표정 ─────────────────────────
        float StrainNow()
        {
            float rr = mode == Mode.Lifting ? curR : Ratio();
            float fat = FatigueOf(Ex) / 100f;
            float sv = Mathf.Clamp01((rr - 0.35f) / 0.9f) * 0.8f + fat * 0.15f;
            if (mode == Mode.Lifting && curOver > 0f) sv += 0.2f;

            if (mode != Mode.Lifting) return Mathf.Clamp01(sv * 0.3f);

            switch (phase)
            {
                case Phase.Gauge:
                {
                    sv *= 0.6f;
                    if (Bench)
                    {
                        float prox = 0f;
                        for (int i = 0; i < rings.Count; i++)
                            if (!rings[i].done && benchT >= rings[i].spawnT)
                                prox = Mathf.Max(prox, Mathf.Clamp01(1f - (rings[i].hitT - benchT) / Mathf.Max(0.3f, approachT)));
                        float outFrac = repT > 0.3f ? outT / repT : 0f;
                        sv += 0.2f * prox + 0.25f * Mathf.Clamp01(outFrac * 2f);
                        if (Mathf.Abs(barAngle) > band) sv += 0.15f;
                    }
                    break;
                }
                case Phase.Rep:
                {
                    float sn = Mathf.Sin(Mathf.PI * Mathf.Clamp01(animT / Mathf.Max(0.01f, animDur)));
                    sv += (0.35f + 0.35f * Mathf.Clamp01(curR)) * sn;
                    break;
                }
                default: sv = 1f; break;
            }
            return Mathf.Clamp01(sv);
        }

        FaceState FaceNow()
        {
            FaceState f = new FaceState();
            f.strain = StrainNow();
            f.time = clock;
            f.hurt = mode == Mode.Injury || (mode == Mode.Lifting && phase == Phase.Hurt);
            f.fail = mode == Mode.Lifting && phase == Phase.Fail;
            return f;
        }

        // ───────────────────────── 그림 ─────────────────────────
        void RenderBench()
        {
            BenchView v = new BenchView();
            v.stat = s.stat;
            v.time = clock;
            v.weight = weight;
            v.face = FaceNow();
            v.hurt = v.face.hurt;

            float height = 1f;
            float angle = barAngle;
            switch (mode)
            {
                case Mode.Setup:
                    height = 1f;
                    angle = 4f * Mathf.Sin(clock * 1.3f);
                    break;
                case Mode.Lifting:
                    switch (phase)
                    {
                        case Phase.Rep:
                        {
                            float sn = Mathf.Sin(Mathf.PI * Mathf.Clamp01(animT / Mathf.Max(0.01f, animDur)));
                            height = 1f - sn;      // 가슴까지 내렸다가 다시 밀어 올림
                            break;
                        }
                        case Phase.Fail:
                        {
                            float k = Mathf.Clamp01(animT / 0.5f);
                            height = 1f - 0.7f * k;
                            float dirSign = barAngle >= 0f ? 1f : -1f;
                            angle = Mathf.Lerp(barAngle, dirSign * MaxBarAngle, Mathf.Clamp01(animT / 0.4f));
                            break;
                        }
                        case Phase.Hurt:
                            height = Mathf.Lerp(1f, 0.25f, Mathf.Clamp01(animT * 3f));
                            angle = Mathf.Sin(clock * 40f) * 6f;
                            break;
                    }
                    break;
                default:
                    height = 0.15f;
                    angle = 0f;
                    break;
            }
            v.height = height;
            v.barAngle = angle;
            benchHeight = height;
            BenchArt.DrawLifter(canvas, v);
        }

        void EnsureRingTex()
        {
            if (ringTex != null) return;
            ringTex = MakeRingTex(128, 0.09f);
            discTex = MakeRingTex(128, 1f);
        }

        static Texture2D MakeRingTex(int size, float thickness)
        {
            var t = new Texture2D(size, size, TextureFormat.RGBA32, false);
            t.filterMode = FilterMode.Bilinear;
            t.wrapMode = TextureWrapMode.Clamp;
            var px = new Color32[size * size];
            float c = (size - 1) * 0.5f, R = size * 0.5f - 1f;
            for (int y = 0; y < size; y++)
                for (int x = 0; x < size; x++)
                {
                    float d = Mathf.Sqrt((x - c) * (x - c) + (y - c) * (y - c));
                    float a = Mathf.Clamp01(R - d + 0.5f) * Mathf.Clamp01(d - (R - thickness * R) + 0.5f);
                    px[y * size + x] = new Color32(255, 255, 255, (byte)Mathf.RoundToInt(a * 255f));
                }
            t.SetPixels32(px);
            t.Apply();
            return t;
        }

        void DrawCircle(Texture2D tex, Vector2 c, float radius, Color col)
        {
            GUI.color = col;
            GUI.DrawTexture(new Rect(c.x - radius, c.y - radius, radius * 2f, radius * 2f), tex);
            GUI.color = Color.white;
        }

        void DrawLiftingBench()
        {
            EnsureRingTex();

            Rect hr = new Rect(280, 58, 400, 70);
            GUI.Box(hr, GUIContent.none, stPanel);
            GUI.Label(new Rect(hr.x, hr.y + 6, hr.width, 30), "<b>" + Ex.name + "  " + weight.ToString("0.#") + "kg</b>", stCenter);
            GUI.Label(new Rect(hr.x, hr.y + 34, hr.width, 30), "<size=26><b>" + repsDone + "</b></size> / " + targetReps + "회", stCenter);

            // 줄어드는 원 + 맞췄을 때 퍼지는 효과
            Vector2 left, right;
            BenchArt.EndsVirtual(barAngle, benchHeight, out left, out right);
            const float targetR = 44f;
            for (int i = 0; i < rings.Count; i++)
            {
                Ring g = rings[i];
                Vector2 pos = g.side == 0 ? left : right;
                Color tint = g.side == 0 ? new Color(0.45f, 0.88f, 1f) : new Color(1f, 0.66f, 0.32f);

                if (!g.done)
                {
                    if (phase != Phase.Gauge || benchT < g.spawnT) continue;
                    float remain = Mathf.Max(0f, g.hitT - benchT);
                    float prog = Mathf.Clamp01(remain / Mathf.Max(0.3f, approachT));
                    float a = 0.35f + 0.65f * (1f - prog);
                    DrawCircle(discTex, pos, targetR, new Color(tint.r, tint.g, tint.b, 0.18f));
                    DrawCircle(ringTex, pos, targetR, new Color(1f, 1f, 1f, 0.95f));
                    DrawCircle(ringTex, pos, targetR * (1f + 2.6f * prog), new Color(tint.r, tint.g, tint.b, a));
                    GUI.Label(new Rect(pos.x - 40, pos.y - 14, 80, 28), g.side == 0 ? "<b>L</b>" : "<b>R</b>", stCenter);
                }
                else
                {
                    float age = clock - g.doneClock;
                    if (age > 0.4f) continue;
                    float k = age / 0.4f;
                    Color burst = g.grade == Grade.Perfect ? new Color(1f, 0.9f, 0.3f)
                                : g.grade == Grade.Good ? new Color(0.5f, 1f, 0.5f)
                                : g.grade == Grade.Sloppy ? new Color(1f, 0.6f, 0.25f) : new Color(1f, 0.3f, 0.3f);
                    burst.a = 1f - k;
                    DrawCircle(ringTex, pos, targetR * (1f + 0.9f * k), burst);
                }
            }

            // 균형 막대: 하얀 표시가 초록 안에 있으면 안전, 하늘색 선은 내 폰 기울기
            Rect panel = new Rect(BenchMeterRect.x - 12, BenchMeterRect.y - 40, BenchMeterRect.width + 24, 84);
            GUI.Box(panel, GUIContent.none, stPanel);
            string hint = TiltSensor.Active
                ? "폰을 좌우로 <b>기울여</b> 바를 수평으로 · 원이 맞으면 <b>터치</b>"
                : "<b>A/D</b> 또는 아래 막대 <b>드래그</b>로 기울이기 · <b>F/J</b>·클릭으로 원 치기";
            GUI.Label(new Rect(panel.x, panel.y + 4, panel.width, 26), hint, stCenter);

            Rect m = BenchMeterRect;
            Fill(m, new Color(0.08f, 0.06f, 0.1f));
            float cx = m.x + m.width * 0.5f, half = m.width * 0.5f;
            float bw = band / MaxBarAngle * half;
            Fill(new Rect(cx - bw, m.y + 2, bw * 2f, m.height - 4), new Color(0.3f, 0.85f, 0.4f, 0.75f));
            Fill(new Rect(cx - 1, m.y, 2, m.height), new Color(1f, 1f, 1f, 0.35f));
            float tx = cx + Mathf.Clamp(tiltIn * TiltGain, -MaxBarAngle, MaxBarAngle) / MaxBarAngle * half;
            Fill(new Rect(tx - 1, m.y - 3, 2, m.height + 6), new Color(0.5f, 0.9f, 1f, 0.9f));
            float bx = cx + Mathf.Clamp(barAngle, -MaxBarAngle, MaxBarAngle) / MaxBarAngle * half;
            bool outside = Mathf.Abs(barAngle) > band;
            Fill(new Rect(bx - 4, m.y - 5, 8, m.height + 10), outside ? new Color(1f, 0.35f, 0.3f) : Color.white);

            // 에너지/피로
            GUI.Label(new Rect(16, 470, 200, 24), "<size=14>에너지</size>", stSmall);
            Bar(new Rect(16, 494, 190, 14), s.energy / MaxEnergy, new Color(0.35f, 0.85f, 0.45f));
            GUI.Label(new Rect(16, 510, 200, 24), "<size=14>피로 " + Mathf.RoundToInt(FatigueOf(Ex)) + "</size>", stSmall);

            if (phase == Phase.Gauge && Btn(BenchStopRect, "그만하기 <size=14>(Esc)</size>")) StopSetEarly();
        }

        void DrawBenchSetupExtras(Rect r)
        {
            string state = TiltSensor.Active ? "<color=#8cff8c>센서 켜짐</color>" : "<color=#b8b0d0>센서 없음 (A/D·드래그)</color>";
            if (Btn(r, "<size=13>" + state + "  ·  방향 반전: <b>" + (invertTilt ? "켬" : "끔") + "</b></size>"))
            {
                invertTilt = !invertTilt;
                PlayerPrefs.SetInt(InvertKey, invertTilt ? 1 : 0);
                PlayerPrefs.Save();
            }
        }
    }
}
