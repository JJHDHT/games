using System.Collections.Generic;
using UnityEngine;

namespace IronPixel
{
    /// <summary>
    /// 게임 전체. 씬에 아무것도 놓지 않아도 Play 하면 자동으로 생성된다.
    /// 그림은 160x90 픽셀 캔버스에 그려서 확대, UI는 IMGUI(960x540 가상 해상도).
    /// </summary>
    [Unity.Scripting.LifecycleManagement.NoAutoStaticsCleanup]
    public partial class GymGame : MonoBehaviour
    {
        enum Mode { Gym, Setup, Lifting, Result, Injury, Sleep, Help, Goal }
        enum Phase { Gauge, Rep, Fail, Hurt }
        enum Grade { Perfect, Good, Sloppy, Fail }

        const float VW = 960f, VH = 540f;
        const string SaveKey = "IronPixel.Save.v1";
        const int CharX = 80;

        static GymGame instance;

        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        static void Boot()
        {
            if (instance != null) return;
            Camera cam = Camera.main;
            if (cam == null)
            {
                cam = new GameObject("Main Camera").AddComponent<Camera>();
                cam.tag = "MainCamera";
                cam.orthographic = true;
            }
            cam.clearFlags = CameraClearFlags.SolidColor;
            cam.backgroundColor = Color.black;
            var go = new GameObject("IronPixel");
            go.AddComponent<GymGame>();
            DontDestroyOnLoad(go);
        }

        SaveData s;
        PixelCanvas canvas;
        Color32[] gymBg, benchBg;
        Mode mode = Mode.Gym;

        int exIdx;
        float weight;
        int targetReps = 8;

        // 세트 진행
        Phase phase;
        float needle, needleDir = 1f, needleSpeed, zoneC, zoneW;
        float curR, curOver;
        float animT, animDur;
        int repsDone, nPerfect, nGood, nSloppy;
        bool exhausted, setWasWarm, newRecord, goalPending;
        float setE1RM;
        readonly float[] setGain = new float[Muscle.Count];
        string resultTitle = "";
        string failWhy = "";    // 실패했을 때 결과 화면에 보여 줄 원인 (처음 생긴 것 하나만)
        readonly List<string> resultLines = new List<string>();
        int hurtPart, hurtDays;
        readonly List<string> hurtCauses = new List<string>();
        readonly float[] sleepGain = new float[Muscle.Count];
        bool sleptRestDay;
        int sleptMeals;

        // 연출
        float shake, clock;
        string pop = ""; Color popColor = Color.white; float popT;
        string toast = ""; float toastT;
        bool spaceHeld;
        float resetArmedT;
        bool touchUi;           // 터치 화면이면 PC 키 안내(Space·Esc 등)를 숨긴다. 마지막에 쓴 입력(터치/키보드)을 따른다.
#if UNITY_WEBGL && !UNITY_EDITOR
        [System.Runtime.InteropServices.DllImport("__Internal")] static extern int IronPixel_TouchUi();
#endif

        Exercise Ex { get { return Exercises.All[exIdx]; } }
        float MaxEnergy { get { return 60f + s.stamina; } }
        float Total3 { get { return s.bestE1RM[Exercises.Bench] + s.bestE1RM[Exercises.Squat] + s.bestE1RM[Exercises.Deadlift]; } }

        // ───────────────────────── 수명주기 ─────────────────────────
        void Awake()
        {
            if (instance != null && instance != this) { Destroy(gameObject); return; }
            instance = this;
            Application.targetFrameRate = 60;
            canvas = new PixelCanvas(PixelArt.W, PixelArt.H);
            PixelArt.DrawGym(canvas);
            gymBg = canvas.Snapshot();
            BenchArt.DrawBackground(canvas);
            benchBg = canvas.Snapshot();
            canvas.Restore(gymBg);
            invertTilt = PlayerPrefs.GetInt(InvertKey, 0) == 1;
            touchUi = GuessTouchUi();
            Load();
        }

        void Load()
        {
            string json = PlayerPrefs.GetString(SaveKey, "");
            s = null;
            if (!string.IsNullOrEmpty(json))
            {
                try { s = JsonUtility.FromJson<SaveData>(json); } catch { s = null; }
            }
            if (s == null || !s.IsValid()) s = new SaveData();
        }

        void Save()
        {
            PlayerPrefs.SetString(SaveKey, JsonUtility.ToJson(s));
            PlayerPrefs.Save();
        }

        void Update()
        {
            float dt = Time.deltaTime;
            clock += dt;
            if (popT > 0f) popT -= dt;
            if (toastT > 0f) toastT -= dt;
            if (resetArmedT > 0f) resetArmedT -= dt;
            if (Input.touchCount > 0) touchUi = true;
            shake = Mathf.Max(0f, shake - dt * 1.5f);
            if (mode == Mode.Lifting) UpdateLift(dt);
            if (mode == Mode.Lifting && Bench && phase == Phase.Gauge) BenchPollInput();
            Render();
        }

        // ───────────────────────── 계산 ─────────────────────────
        float FatigueOf(Exercise e)
        {
            float f = 0f;
            for (int m = 0; m < Muscle.Count; m++) f += e.train[m] * s.fatigue[m];
            return f;
        }

        float EffE1RM(Exercise e)
        {
            return e.OneRepMax(s.stat) * (1f - Balance.FatigueStrengthLoss * FatigueOf(e) / 100f);
        }

        float Ratio() { return weight / Mathf.Max(1f, EffE1RM(Ex)); }

        int BlockedDays(Exercise e)
        {
            int d = 0;
            for (int p = 0; p < BodyPart.Count; p++)
                if (e.injury[p] > 0f) d = Mathf.Max(d, s.injuryDays[p]);
            return d;
        }

        static string Feel(float r, out Color col)
        {
            if (r < 0.5f) { col = new Color(0.6f, 0.85f, 1f); return "깃털 같다"; }
            if (r < 0.7f) { col = new Color(0.5f, 1f, 0.5f); return "가볍다"; }
            if (r < 0.85f) { col = new Color(0.85f, 1f, 0.4f); return "적당히 묵직하다"; }
            if (r < 0.95f) { col = new Color(1f, 0.8f, 0.3f); return "무겁다"; }
            if (r < 1.02f) { col = new Color(1f, 0.5f, 0.2f); return "한계에 가깝다…"; }
            col = new Color(1f, 0.25f, 0.25f); return "이건 무리일지도?!";
        }

        void Toast(string msg) { toast = msg; toastT = 2.5f; }

        void Pop(string msg, Color col) { pop = msg; popColor = col; popT = 0.9f; }

        void SetFailWhy(string why) { if (failWhy.Length == 0) failWhy = why; }

        // ───────────────────────── 행동 ─────────────────────────
        void OpenSetup(int i)
        {
            exIdx = i;
            weight = s.lastWeight[i] > 0f ? s.lastWeight[i] : Ex.startWeight;
            mode = Mode.Setup;
        }

        void ChangeWeight(float d)
        {
            weight = Mathf.Clamp(weight + d, Ex.minWeight, 400f);
        }

        void StartSet()
        {
            int blocked = BlockedDays(Ex);
            if (blocked > 0) { Toast("부상 회복 중이라 할 수 없다 (" + blocked + "일 남음)"); mode = Mode.Gym; return; }
            if (s.energy < 3f) { Toast("에너지가 바닥났다. 먹거나 자자."); return; }
            s.lastWeight[exIdx] = weight;
            repsDone = nPerfect = nGood = nSloppy = 0;
            exhausted = false;
            newRecord = false;
            failWhy = "";
            setWasWarm = s.warmedUp[exIdx];
            for (int m = 0; m < Muscle.Count; m++) setGain[m] = 0f;
            mode = Mode.Lifting;
            if (Bench) BenchStartSet();
            StartRep();
        }

        void StartRep()
        {
            float r = Ratio();
            float cap = r <= 1f ? 30f * (1f / r - 1f) + 1f : 0f; // Epley 역산: 이 무게로 가능한 횟수
            float over = (repsDone + 1) - cap;

            float w;
            if (r > 1f) w = Mathf.Max(0.02f, 0.07f - (r - 1f) * 0.4f);
            else w = Mathf.Clamp(0.4f - 0.3f * r, 0.08f, 0.32f);
            if (over > 0f) w *= Mathf.Pow(0.45f, Mathf.Ceil(over));
            if (s.energy < 10f) w *= 0.6f;

            zoneW = Mathf.Max(w, 0.015f);
            zoneC = Random.Range(0.2f, 0.8f);
            needleSpeed = 0.7f + 1.0f * Mathf.Min(r, 1.3f);
            needle = 0f; needleDir = 1f;
            curR = r; curOver = over;
            phase = Phase.Gauge;
            if (Bench) BenchStartRep();
        }

        void UpdateLift(float dt)
        {
            if (Bench) BenchBar(dt);
            switch (phase)
            {
                case Phase.Gauge:
                    if (Bench) { BenchUpdateRep(dt); break; }
                    needle += needleDir * needleSpeed * dt;
                    if (needle > 1f) { needle = Mathf.Clamp01(2f - needle); needleDir = -1f; }
                    else if (needle < 0f) { needle = Mathf.Clamp01(-needle); needleDir = 1f; }
                    break;
                case Phase.Rep:
                    animT += dt;
                    if (animT >= animDur) AfterRep();
                    break;
                case Phase.Fail:
                    animT += dt;
                    if (animT >= 1.3f) FinishSet();
                    break;
                case Phase.Hurt:
                    animT += dt;
                    if (animT >= 1.5f) mode = Mode.Injury;
                    break;
            }
        }

        void Press()
        {
            if (mode != Mode.Lifting || phase != Phase.Gauge) return;
            if (Bench) return;   // 벤치는 줄어드는 원을 터치해서 진행 (GymGameBench.cs)

            float d = Mathf.Abs(needle - zoneC);
            Grade g = d <= zoneW * 0.25f ? Grade.Perfect
                    : d <= zoneW * 0.5f ? Grade.Good
                    : d <= zoneW ? Grade.Sloppy : Grade.Fail;
            if (g == Grade.Fail) SetFailWhy("바늘이 주황 구간 밖에 있을 때 눌렀다.");
            ApplyRep(g);
        }

        /// <summary>한 번의 반복 결과를 반영한다 (부상 판정·근성장·피로). 게이지 운동과 벤치 미니게임이 같이 쓴다.</summary>
        void ApplyRep(Grade g)
        {
            float r = curR;

            // 부상 확률
            float p = 0.002f;
            if (r > 1f) p += (r - 1f) * 2.5f;                                  // 한계 초과
            if (g == Grade.Sloppy) p += 0.04f + 0.15f * Mathf.Max(0f, r - 0.7f); // 자세 붕괴
            if (g == Grade.Fail) p += 0.05f + 0.4f * Mathf.Max(0f, r - 0.8f);    // 실패
            if (curOver > 0f) p += 0.03f * Mathf.Ceil(curOver);                  // 짜내기 반복
            float fat = FatigueOf(Ex);
            if (fat > 60f) p += (fat - 60f) / 250f;                              // 과피로
            if (!s.warmedUp[exIdx] && r > 0.8f) p += 0.08f;                      // 워밍업 없이 고중량
            if (g == Grade.Perfect) p *= 0.5f;
            p = Mathf.Clamp(p, 0f, 0.9f);

            if (Random.value < p) { Injure(r, g, fat); return; }

            if (g == Grade.Fail)
            {
                Pop("실패…", new Color(1f, 0.3f, 0.3f));
                resultTitle = "실패! 바를 내려놓았다";
                phase = Phase.Fail; animT = 0f;
                return;
            }

            repsDone++;
            float q;
            if (g == Grade.Perfect) { nPerfect++; q = 1.2f; Pop("PERFECT!", new Color(1f, 0.85f, 0.2f)); }
            else if (g == Grade.Good) { nGood++; q = 1f; Pop("GOOD", new Color(0.4f, 1f, 0.4f)); }
            else { nSloppy++; q = 0.6f; Pop("자세 무너짐!", new Color(1f, 0.55f, 0.2f)); }

            // 근성장 자극(자고 나면 반영) + 피로
            float stim = r < 0.5f ? 0.2f * r : Mathf.Pow(Mathf.Min(r, 1.1f), 2f) * 1.2f;
            for (int m = 0; m < Muscle.Count; m++)
            {
                float tr = Ex.train[m];
                if (tr <= 0f) continue;
                float gain = Balance.BaseGain * stim * tr * q * Mathf.Max(0f, 1f - s.fatigue[m] / 150f);
                s.pending[m] += gain;
                setGain[m] += gain;
                s.fatigue[m] = Mathf.Min(100f, s.fatigue[m] + (0.8f + 1.6f * r) * tr);
            }
            s.energy -= 1f + 2f * Mathf.Min(r, 1.2f);
            if (s.energy <= 0f) { s.energy = 0f; exhausted = true; }

            animDur = 0.45f + 0.45f * Mathf.Clamp01(r) + (curOver > 0f ? 0.4f : 0f);
            animT = 0f;
            phase = Phase.Rep;
        }

        void AfterRep()
        {
            if (repsDone >= targetReps) { resultTitle = "세트 완료!"; FinishSet(); }
            else if (exhausted) { resultTitle = "기진맥진… 더는 못 하겠다"; FinishSet(); }
            else StartRep();
        }

        void Injure(float r, Grade g, float fat)
        {
            Exercise e = Ex;
            float sum = 0f;
            for (int i = 0; i < BodyPart.Count; i++) sum += e.injury[i];
            float roll = Random.value * sum;
            int part = 0;
            for (int i = 0; i < BodyPart.Count; i++)
            {
                if (e.injury[i] <= 0f) continue;
                part = i;
                roll -= e.injury[i];
                if (roll <= 0f) break;
            }

            int days = 2 + Random.Range(0, 4) + Mathf.RoundToInt(Mathf.Max(0f, r - 1f) * 40f) + (g == Grade.Fail ? 3 : 0);
            days = Mathf.Clamp(days, 2, 30);
            hurtPart = part; hurtDays = days;
            s.injuryDays[part] = Mathf.Max(s.injuryDays[part], days);
            s.injuriesTotal++;

            hurtCauses.Clear();
            if (r > 1f) hurtCauses.Add("지금 들 수 있는 한계보다 약 " + Mathf.RoundToInt((r - 1f) * 100f) + "% 무거웠다.");
            if (!s.warmedUp[exIdx] && r > 0.8f) hurtCauses.Add("워밍업 없이 바로 고중량을 들었다.");
            if (g == Grade.Sloppy) hurtCauses.Add("자세가 무너진 채로 밀어붙였다.");
            if (g == Grade.Fail) hurtCauses.Add("실패하면서 바를 제대로 통제하지 못했다.");
            if (curOver > 0f) hurtCauses.Add("힘이 다 빠졌는데 반복을 짜냈다.");
            if (fat > 60f) hurtCauses.Add("근육이 너무 지친 상태였다.");
            if (hurtCauses.Count == 0) hurtCauses.Add("운이 나빴다… 가벼운 무게도 방심은 금물.");

            if (days >= 10)
            {
                for (int m = 0; m < Muscle.Count; m++)
                    if (e.train[m] > 0f) { s.stat[m] *= 0.97f; s.pending[m] *= 0.5f; }
                hurtCauses.Add("<color=#ff7070>심한 부상으로 근력이 조금 줄었다.</color>");
            }

            RecordSet();
            Pop("으악!", new Color(1f, 0.2f, 0.2f));
            phase = Phase.Hurt; animT = 0f; shake = 1f;
            Save();
        }

        void RecordSet()
        {
            setE1RM = 0f;
            if (repsDone <= 0) return;
            setE1RM = repsDone == 1 ? weight : weight * (1f + repsDone / 30f);
            if (setE1RM > s.bestE1RM[exIdx] + 0.01f) { s.bestE1RM[exIdx] = setE1RM; newRecord = true; }
            if (weight > s.bestWeight[exIdx] || (Mathf.Approximately(weight, s.bestWeight[exIdx]) && repsDone > s.bestWeightReps[exIdx]))
            {
                s.bestWeight[exIdx] = weight;
                s.bestWeightReps[exIdx] = repsDone;
            }
            s.totalSets++;
            s.setsToday++;
            s.warmedUp[exIdx] = true;
            if (!s.clearedGoal && Total3 >= Balance.GoalTotal) { s.clearedGoal = true; goalPending = true; }
        }

        void FinishSet()
        {
            RecordSet();
            resultLines.Clear();
            if (failWhy.Length > 0) resultLines.Add("<color=#ff9090>실패 원인: " + failWhy + "</color>");
            resultLines.Add(Ex.name + "  " + weight.ToString("0.#") + "kg × " + repsDone + "회  (목표 " + targetReps + "회)");
            resultLines.Add("PERFECT " + nPerfect + "  ·  GOOD " + nGood + "  ·  자세 무너짐 " + nSloppy);
            if (repsDone > 0)
                resultLines.Add("이 세트 추정 1RM: " + setE1RM.ToString("0.#") + "kg" + (newRecord ? "  <color=#ffd84a>★ 신기록!</color>" : ""));

            string gains = "";
            for (int m = 0; m < Muscle.Count; m++)
                if (setGain[m] > 0.005f) gains += (gains.Length > 0 ? ", " : "") + Muscle.Names[m] + " +" + setGain[m].ToString("0.00");
            if (gains.Length > 0) resultLines.Add("근성장 자극: <color=#8cff8c>" + gains + "</color>  (자고 나면 반영)");
            else resultLines.Add("근성장 자극이 거의 없었다. 너무 가볍거나 너무 지쳤다.");

            if (curR < 0.5f && repsDone > 0) resultLines.Add("<color=#9fd8ff>너무 가벼워서 워밍업 정도였다.</color>");
            if (nSloppy > 0) resultLines.Add("<color=#ffb060>자세가 무너지면 부상 위험이 커진다.</color>");
            resultLines.Add("에너지 " + Mathf.CeilToInt(s.energy) + " / " + Mathf.CeilToInt(MaxEnergy));

            mode = Mode.Result;
            Save();
        }

        void StopSetEarly()
        {
            if (mode != Mode.Lifting || phase != Phase.Gauge) return;
            resultTitle = repsDone > 0 ? "세트를 마쳤다" : "바를 내려놓았다";
            FinishSet();
        }

        void Eat()
        {
            if (s.meals >= Balance.MealsPerDay) { Toast("오늘은 더 못 먹겠다. 배부르다!"); return; }
            s.meals++;
            s.energy = Mathf.Min(MaxEnergy, s.energy + Balance.MealEnergy);
            string[] menu = { "닭가슴살 도시락", "단백질 쉐이크", "소고기 덮밥" };
            Toast(menu[(s.meals - 1) % menu.Length] + " 냠냠! 에너지 +" + Balance.MealEnergy + ", 근성장 효율 UP");
            Save();
        }

        void Sleep()
        {
            sleptMeals = s.meals;
            sleptRestDay = s.setsToday == 0;
            float mealMul = 0.55f + 0.15f * s.meals;
            for (int m = 0; m < Muscle.Count; m++)
            {
                float gain = s.pending[m] * mealMul * (100f / (s.stat[m] + 50f)); // 초보자일수록 빨리 큼
                s.stat[m] += gain;
                sleepGain[m] = gain;
                s.pending[m] = 0f;
                float rec = 45f + 8f * s.meals + (sleptRestDay ? 20f : 0f);
                s.fatigue[m] = Mathf.Max(0f, s.fatigue[m] - rec);
            }
            for (int p = 0; p < BodyPart.Count; p++)
                if (s.injuryDays[p] > 0) s.injuryDays[p]--;
            s.stamina += Mathf.Min(3f, s.setsToday * 0.25f);
            s.day++;
            s.meals = 0;
            s.setsToday = 0;
            for (int i = 0; i < Exercises.Count; i++) s.warmedUp[i] = false;
            s.energy = MaxEnergy;
            mode = Mode.Sleep;
            Save();
        }

        void CloseModal()
        {
            if (mode == Mode.Result || mode == Mode.Injury)
            {
                if (goalPending) { goalPending = false; mode = Mode.Goal; return; }
                mode = (mode == Mode.Result && BlockedDays(Ex) == 0) ? Mode.Setup : Mode.Gym;
                return;
            }
            mode = Mode.Gym;
        }

        void ResetAll()
        {
            s = new SaveData();
            Save();
            mode = Mode.Gym;
            Toast("처음부터 다시 시작!");
        }

        // ───────────────────────── 렌더 ─────────────────────────
        void Render()
        {
            if (Bench && (mode == Mode.Setup || mode == Mode.Lifting || mode == Mode.Result || mode == Mode.Injury))
            {
                canvas.Restore(benchBg);
                RenderBench();
                canvas.Apply();
                return;
            }
            canvas.Restore(gymBg);

            LifterView v = new LifterView();
            v.x = CharX;
            v.stat = s.stat;
            v.time = clock;
            v.pose = Pose.Idle;
            float avgF = 0f;
            for (int m = 0; m < Muscle.Count; m++) avgF += s.fatigue[m];
            v.fatigue = avgF / Muscle.Count;

            if (mode == Mode.Setup || mode == Mode.Lifting || mode == Mode.Result || mode == Mode.Injury)
            {
                v.pose = Ex.pose;
                v.weight = weight;
                float rest = Ex.startsAtTop ? 0f : 1f;
                v.param = rest;

                if (mode == Mode.Lifting)
                {
                    v.strain = curR > 0.9f || curOver > 0f;
                    switch (phase)
                    {
                        case Phase.Gauge:
                            if (v.strain) v.param = rest + (rest == 0f ? 0.03f : -0.03f) * Mathf.Abs(Mathf.Sin(clock * 25f));
                            break;
                        case Phase.Rep:
                        {
                            float sn = Mathf.Sin(Mathf.PI * Mathf.Clamp01(animT / animDur));
                            v.param = rest == 0f ? sn : 1f - sn;
                            break;
                        }
                        case Phase.Fail:
                            v.strain = true;
                            if (Ex.pose == Pose.Curl) v.param = 0.45f * Mathf.Sin(Mathf.PI * Mathf.Clamp01(animT / 0.8f));
                            else if (Ex.pose == Pose.Deadlift) v.param = 1f - 0.12f * Mathf.Abs(Mathf.Sin(animT * 18f));
                            else v.param = Mathf.Clamp01(animT / 0.5f) - 0.03f * Mathf.Abs(Mathf.Sin(animT * 30f));
                            break;
                        case Phase.Hurt:
                            v.hurt = true;
                            v.param = rest == 0f ? Mathf.Clamp01(animT * 3f) : 1f;
                            if (Ex.pose == Pose.Curl) v.param = 0f;
                            break;
                    }
                }
                else if (mode == Mode.Injury)
                {
                    v.hurt = true;
                    v.param = rest == 0f && Ex.pose != Pose.Curl ? 1f : rest;
                }
            }

            PixelArt.DrawLifter(canvas, v);
            if (mode == Mode.Lifting) FaceArt.DrawCam(canvas, FaceNow());
            canvas.Apply();
        }

        // ───────────────────────── UI ─────────────────────────
        GUIStyle stPanel, stButton, stLabel, stSmall, stTitle, stBig, stCenter, stPop;
        Texture2D white;
        Font font;

        static Texture2D FrameTex(Color32 border, Color32 light, Color32 fill)
        {
            var t = new Texture2D(8, 8, TextureFormat.RGBA32, false);
            t.filterMode = FilterMode.Point;
            t.wrapMode = TextureWrapMode.Clamp;
            var px = new Color32[64];
            for (int y = 0; y < 8; y++)
                for (int x = 0; x < 8; x++)
                {
                    bool ex = x == 0 || x == 7, ey = y == 0 || y == 7;
                    Color32 c;
                    if (ex && ey) c = new Color32(0, 0, 0, 0);
                    else if (ex || ey) c = border;
                    else if (x == 1 || y == 6) c = light;
                    else c = fill;
                    px[y * 8 + x] = c;
                }
            t.SetPixels32(px);
            t.Apply();
            return t;
        }

        void EnsureStyles()
        {
            if (stPanel != null) return;
            white = Texture2D.whiteTexture;
            // 웹 빌드에서는 OS 폰트를 못 쓰므로 프로젝트에 넣은 나눔고딕을 우선 사용
            font = Resources.Load<Font>("Fonts/NanumGothic");
            if (font == null) font = Font.CreateDynamicFontFromOSFont(new[] { "Malgun Gothic", "맑은 고딕", "Apple SD Gothic Neo", "AppleSDGothicNeo-Regular", "Noto Sans CJK KR", "NanumGothic", "Arial" }, 18);

            stLabel = new GUIStyle();
            stLabel.font = font;
            stLabel.fontSize = 20;
            stLabel.normal.textColor = new Color(0.95f, 0.93f, 0.88f);
            stLabel.richText = true;
            stLabel.wordWrap = true;

            stSmall = new GUIStyle(stLabel); stSmall.fontSize = 18;
            stTitle = new GUIStyle(stLabel); stTitle.fontSize = 26; stTitle.fontStyle = FontStyle.Bold;
            stBig = new GUIStyle(stLabel); stBig.fontSize = 36; stBig.fontStyle = FontStyle.Bold; stBig.alignment = TextAnchor.MiddleCenter;
            stCenter = new GUIStyle(stLabel); stCenter.alignment = TextAnchor.MiddleCenter;
            stPop = new GUIStyle(stBig); stPop.fontSize = 44;

            stPanel = new GUIStyle();
            stPanel.normal.background = FrameTex(new Color32(16, 12, 20, 255), new Color32(110, 96, 140, 230), new Color32(30, 24, 42, 225));
            stPanel.border = new RectOffset(3, 3, 3, 3);

            stButton = new GUIStyle(stLabel);
            stButton.alignment = TextAnchor.MiddleCenter;
            stButton.wordWrap = false;
            stButton.fontSize = 22;
            stButton.border = new RectOffset(3, 3, 3, 3);
            stButton.normal.background = FrameTex(new Color32(16, 12, 20, 255), new Color32(150, 130, 190, 255), new Color32(76, 62, 108, 255));
            stButton.hover.background = FrameTex(new Color32(16, 12, 20, 255), new Color32(190, 170, 230, 255), new Color32(104, 86, 148, 255));
            stButton.active.background = FrameTex(new Color32(16, 12, 20, 255), new Color32(80, 66, 110, 255), new Color32(52, 42, 76, 255));
            stButton.normal.textColor = stButton.hover.textColor = stButton.active.textColor = Color.white;
        }

        void Bar(Rect r, float v, Color fill)
        {
            GUI.color = new Color(0f, 0f, 0f, 0.6f);
            GUI.DrawTexture(r, white);
            GUI.color = fill;
            GUI.DrawTexture(new Rect(r.x + 2, r.y + 2, (r.width - 4) * Mathf.Clamp01(v), r.height - 4), white);
            GUI.color = Color.white;
        }

        void Fill(Rect r, Color c)
        {
            GUI.color = c;
            GUI.DrawTexture(r, white);
            GUI.color = Color.white;
        }

        bool Btn(Rect r, string text) { return GUI.Button(r, text, stButton); }

        static bool GuessTouchUi()
        {
#if UNITY_WEBGL && !UNITY_EDITOR
            return IronPixel_TouchUi() != 0;   // 손가락이 주 입력인 기기 (주소 뒤 ?touch=1 / ?touch=0 으로 강제 가능)
#else
            return Application.isMobilePlatform;
#endif
        }

        /// <summary>PC 키 안내 꼬리표. 터치 화면에서는 빈 문자열.</summary>
        string K(string key) { return touchUi ? "" : "  <size=17><color=#b8b0d0>(" + key + ")</color></size>"; }

        void HandleKeys()
        {
            Event e = Event.current;
            if (e.type == EventType.KeyUp && e.keyCode == KeyCode.Space) { spaceHeld = false; return; }
            if (e.type != EventType.KeyDown || e.keyCode == KeyCode.None) return;
            touchUi = false;   // 키보드를 쓰면 키 안내를 다시 보여 준다

            switch (e.keyCode)
            {
                case KeyCode.Space:
                    if (!spaceHeld)
                    {
                        spaceHeld = true;
                        if (mode == Mode.Setup) StartSet();
                        else if (mode == Mode.Lifting) { if (Bench) BenchTapNearest(); else Press(); }
                        else if (mode == Mode.Result || mode == Mode.Injury || mode == Mode.Sleep || mode == Mode.Help || mode == Mode.Goal)
                            CloseModal();
                    }
                    break;
                case KeyCode.Escape:
                    if (mode == Mode.Setup) mode = Mode.Gym;
                    else if (mode == Mode.Lifting) StopSetEarly();
                    else if (mode == Mode.Help) mode = Mode.Gym;
                    break;
                case KeyCode.LeftArrow: if (mode == Mode.Setup) ChangeWeight(-2.5f); break;
                case KeyCode.RightArrow: if (mode == Mode.Setup) ChangeWeight(2.5f); break;
                case KeyCode.UpArrow: if (mode == Mode.Setup) targetReps = Mathf.Min(20, targetReps + 1); break;
                case KeyCode.DownArrow: if (mode == Mode.Setup) targetReps = Mathf.Max(1, targetReps - 1); break;
                case KeyCode.Alpha1: if (mode == Mode.Gym) TryOpen(0); break;
                case KeyCode.Alpha2: if (mode == Mode.Gym) TryOpen(1); break;
                case KeyCode.Alpha3: if (mode == Mode.Gym) TryOpen(2); break;
                case KeyCode.Alpha4: if (mode == Mode.Gym) TryOpen(3); break;
                default: return;
            }
            e.Use();
        }

        void TryOpen(int i)
        {
            if (BlockedDays(Exercises.All[i]) > 0) { Toast("부상 회복 중이다."); return; }
            OpenSetup(i);
        }

        void OnGUI()
        {
            EnsureStyles();
            HandleKeys();

            float sc = Mathf.Min(Screen.width / VW, Screen.height / VH);
            float ox = (Screen.width - VW * sc) * 0.5f, oy = (Screen.height - VH * sc) * 0.5f;
            GUI.matrix = Matrix4x4.TRS(new Vector3(ox, oy, 0f), Quaternion.identity, new Vector3(sc, sc, 1f));

            float sx = 0f, sy = 0f;
            if (shake > 0f)
            {
                sx = Mathf.Round(Mathf.Sin(clock * 70f) * 2f) * 6f * shake;
                sy = Mathf.Round(Mathf.Cos(clock * 53f) * 1.5f) * 6f * shake;
            }
            GUI.DrawTexture(new Rect(sx, sy, VW, VH), canvas.Texture);
            if (mode == Mode.Lifting && phase == Phase.Hurt)
                Fill(new Rect(0, 0, VW, VH), new Color(1f, 0f, 0f, 0.25f * Mathf.Abs(Mathf.Sin(animT * 12f))));

            if (mode != Mode.Help) DrawTopBar();   // 도움말은 화면 전체를 쓴다

            switch (mode)
            {
                case Mode.Gym: DrawStats(); DrawGymMenu(); break;
                case Mode.Setup: DrawSetup(); break;
                case Mode.Lifting: DrawLifting(); break;
                case Mode.Result: DrawResult(); break;
                case Mode.Injury: DrawInjury(); break;
                case Mode.Sleep: DrawSleep(); break;
                case Mode.Help: DrawHelp(); break;
                case Mode.Goal: DrawGoal(); break;
            }

            if (popT > 0f && (mode == Mode.Lifting))
            {
                Color c = popColor; c.a = Mathf.Clamp01(popT * 2f);
                GUI.color = new Color(0, 0, 0, c.a);
                Rect pr = Bench ? new Rect(10, 150, 360, 64) : new Rect(260, 150, 440, 64);
                GUI.Label(new Rect(pr.x + 3, pr.y + 3, pr.width, pr.height), pop, stPop);
                GUI.color = c;
                GUI.Label(pr, pop, stPop);
                GUI.color = Color.white;
            }

            if (toastT > 0f)
            {
                Rect r = new Rect(220, 394, 520, 64);
                GUI.color = new Color(1, 1, 1, Mathf.Clamp01(toastT * 2f));
                GUI.Box(r, GUIContent.none, stPanel);
                GUI.Label(r, toast, stCenter);
                GUI.color = Color.white;
            }
        }

        // 크기 기준: 폰 가로(사파리 주소창 포함)에서 가상 1px ≈ 0.63 CSS px.
        // 글자는 18px 이상(본문 20), 누르는 버튼은 높이 56~62px 이상.
        void DrawTopBar()
        {
            Rect r = new Rect(10, 8, 940, 44);
            GUI.Box(r, GUIContent.none, stPanel);
            GUI.Label(new Rect(24, 16, 116, 30), "<b>DAY " + s.day + "</b>", stLabel);
            GUI.Label(new Rect(140, 16, 70, 30), "에너지", stLabel);
            Bar(new Rect(212, 20, 196, 20), s.energy / MaxEnergy, new Color(0.35f, 0.85f, 0.45f));
            GUI.Label(new Rect(416, 16, 96, 30), Mathf.CeilToInt(s.energy) + "/" + Mathf.CeilToInt(MaxEnergy), stLabel);
            GUI.Label(new Rect(516, 16, 116, 30), "식사 " + s.meals + "/" + Balance.MealsPerDay, stLabel);
            string tot = Total3.ToString("0");
            GUI.Label(new Rect(640, 16, 300, 30), "3대 합계 <color=#ffd84a><b>" + tot + "</b></color> / " + Balance.GoalTotal.ToString("0") + "kg", stLabel);
        }

        void DrawStats()
        {
            Rect r = new Rect(10, 58, 262, 400);
            GUI.Box(r, GUIContent.none, stPanel);
            float x = r.x + 14, y = r.y + 10, w = r.width - 28;
            GUI.Label(new Rect(x, y, w, 28), "<b>근력</b>", stLabel);
            GUI.Label(new Rect(x, y + 28, w, 24), "<color=#a8a0c0>(초록 = 자고 나면 성장)</color>", stSmall);
            y += 58;
            for (int m = 0; m < Muscle.Count; m++)
            {
                string pend = s.pending[m] > 0.005f ? "  <color=#8cff8c>+" + s.pending[m].ToString("0.00") + "</color>" : "";
                GUI.Label(new Rect(x, y, w, 28), Muscle.Names[m] + "  <b>" + s.stat[m].ToString("0.0") + "</b>" + pend, stLabel);
                y += 28;
                float f = s.fatigue[m] / 100f;
                GUI.Label(new Rect(x, y, 44, 24), "피로", stSmall);
                Bar(new Rect(x + 44, y + 5, w - 44, 14), f, Color.Lerp(new Color(1f, 0.8f, 0.3f), new Color(1f, 0.25f, 0.2f), f));
                y += 26;
            }
            y += 6;
            GUI.Label(new Rect(x, y, w, 28), "체력  <b>" + s.stamina.ToString("0.0") + "</b>", stLabel);
            y += 32;
            string inj = "";
            for (int p = 0; p < BodyPart.Count; p++)
                if (s.injuryDays[p] > 0) inj += (inj.Length > 0 ? ", " : "") + BodyPart.Names[p] + " " + s.injuryDays[p] + "일";
            GUI.Label(new Rect(x, y, w, 50), inj.Length > 0 ? "<color=#ff7070>부상: " + inj + "</color>" : "<color=#8cff8c>부상 없음</color>", stSmall);
        }

        void DrawGymMenu()
        {
            Rect r = new Rect(688, 58, 262, 400);
            GUI.Box(r, GUIContent.none, stPanel);
            GUI.Label(new Rect(r.x + 14, r.y + 10, r.width - 28, 30), "<b>운동 선택</b>" + K("1~4"), stLabel);
            float y = r.y + 46;
            for (int i = 0; i < Exercises.Count; i++)
            {
                Exercise e = Exercises.All[i];
                int blocked = BlockedDays(e);
                string sub = blocked > 0
                    ? "<color=#ff8080>부상 회복 중 (" + blocked + "일)</color>"
                    : (s.bestE1RM[i] > 0f ? "기록 1RM " + s.bestE1RM[i].ToString("0.#") + "kg" : "기록 없음");
                GUI.enabled = blocked == 0;
                if (Btn(new Rect(r.x + 10, y, r.width - 20, 80), e.name + "\n<size=18>" + sub + "</size>")) OpenSetup(i);
                GUI.enabled = true;
                y += 86;
            }

            const float bw = 176f, gap = 12f, by = 468f;
            float bx = (VW - (bw * 3f + gap * 2f)) * 0.5f;
            if (Btn(new Rect(bx, by, bw, 62), "식사 " + s.meals + "/" + Balance.MealsPerDay)) Eat();
            if (Btn(new Rect(bx + bw + gap, by, bw, 62), "잠자기")) Sleep();
            if (Btn(new Rect(bx + (bw + gap) * 2f, by, bw, 62), "도움말")) mode = Mode.Help;
        }

        void DrawSetup()
        {
            Exercise e = Ex;
            Rect r = new Rect(600, 58, 350, 476);
            GUI.Box(r, GUIContent.none, stPanel);
            float x = r.x + 16, y = r.y + 10, w = r.width - 32;

            GUI.Label(new Rect(x, y, w, 34), "<b>" + e.name + "</b>", stTitle); y += 33;
            GUI.Label(new Rect(x, y, w, 24), "<color=#b8b0d0>" + e.desc + "</color>", stSmall); y += 25;

            GUI.Label(new Rect(x, y, w, 46), weight.ToString("0.#") + " kg", stBig); y += 46;
            float[] steps = { -10f, -2.5f, 2.5f, 10f };
            string[] lbl = { "-10", "-2.5", "+2.5", "+10" };
            float bw = (w - 24f) / 4f;
            for (int i = 0; i < 4; i++)
                if (Btn(new Rect(x + i * (bw + 8f), y, bw, 56), lbl[i])) ChangeWeight(steps[i]);
            y += 62;

            GUI.Label(new Rect(x, y + 15, 112, 28), "목표 반복", stLabel);
            if (Btn(new Rect(x + w - 196, y, 64, 56), "-")) targetReps = Mathf.Max(1, targetReps - 1);
            GUI.Label(new Rect(x + w - 132, y, 68, 56), "<b>" + targetReps + "회</b>", stCenter);
            if (Btn(new Rect(x + w - 64, y, 64, 56), "+")) targetReps = Mathf.Min(20, targetReps + 1);
            y += 62;

            Color fc;
            string feel = Feel(Ratio(), out fc);
            GUI.Label(new Rect(x, y, 60, 28), "느낌", stLabel);
            GUI.color = fc;
            GUI.Label(new Rect(x + 52, y, w - 52, 28), "<b>" + feel + "</b>", stLabel);
            GUI.color = Color.white;
            y += 30;

            string rec = s.bestE1RM[exIdx] > 0f
                ? "기록 1RM " + s.bestE1RM[exIdx].ToString("0.#") + "kg\n최고 " + s.bestWeight[exIdx].ToString("0.#") + "kg × " + s.bestWeightReps[exIdx] + "회"
                : "아직 기록이 없다.\n가벼운 무게부터 감을 잡자.";
            GUI.Label(new Rect(x, y, w, 46), rec, stSmall); y += 46;
            GUI.Label(new Rect(x, y, w, 24),
                s.warmedUp[exIdx] ? "<color=#8cff8c>워밍업 완료</color>" : "<color=#ffb060>워밍업 전 — 첫 세트는 가볍게!</color>", stSmall);

            // 아래 버튼은 운동이 바뀌어도 같은 자리 (엄지가 기억하도록)
            float by = r.yMax - 74;
            if (Bench) DrawBenchSetupExtras(new Rect(x, by - 56, w, 48));
            if (Btn(new Rect(x, by, 110, 62), "뒤로" + K("Esc"))) mode = Mode.Gym;
            if (Btn(new Rect(x + 120, by, w - 120, 62), "<b>시작</b>" + K("Space"))) StartSet();
        }

        void DrawLifting()
        {
            if (Bench) { DrawLiftingBench(); return; }
            Rect stopBtn = new Rect(758, 470, 192, 60);
            Rect liftBtn = new Rect(758, 358, 192, 102);

            // 터치·클릭: 화면 어디든 손을 대는 순간 바로 들기 (떼는 순간이 아니라서 타이밍이 정확).
            // 폰에는 Space 키가 없으니 이게 들기 버튼 역할. "그만하기" 버튼 위만 빼고.
            if (phase == Phase.Gauge)
            {
                Event e = Event.current;
                if (e.type == EventType.MouseDown && e.button == 0 && !stopBtn.Contains(e.mousePosition))
                {
                    Press();
                    e.Use();
                }
            }

            DrawLiftHeader();

            // 게이지
            Rect g = new Rect(230, 474, 500, 44);
            GUI.Box(new Rect(g.x - 10, g.y - 44, g.width + 20, g.height + 56), GUIContent.none, stPanel);
            string hint = phase == Phase.Gauge
                ? (touchUi ? "초록에 맞춰 <b>터치</b>!" : "초록에 맞춰 <b>Space</b> · 클릭!")
                : (phase == Phase.Rep ? "영차…!" : "");
            GUI.Label(new Rect(g.x, g.y - 38, g.width, 30), hint, stCenter);
            Fill(g, new Color(0.08f, 0.06f, 0.1f));
            DrawZone(g, zoneC, zoneW, new Color(1f, 0.6f, 0.2f, 0.85f));
            DrawZone(g, zoneC, zoneW * 0.5f, new Color(0.3f, 0.9f, 0.35f));
            DrawZone(g, zoneC, zoneW * 0.25f, new Color(0.75f, 1f, 0.5f));
            float nx = g.x + needle * g.width;
            Fill(new Rect(nx - 3, g.y - 6, 6, g.height + 12), phase == Phase.Gauge ? Color.white : new Color(1, 1, 1, 0.35f));

            // 폰에서 누를 곳이 보이도록 큰 들기 버튼 (실제 입력은 위의 화면 터치 처리가 받음)
            if (phase == Phase.Gauge)
                GUI.Box(liftBtn, "<size=34><b>들기!</b></size>\n<size=18>" + (touchUi ? "화면 어디든 터치" : "Space · 클릭") + "</size>", stButton);

            DrawEnergyFatigue();

            if (phase == Phase.Gauge && Btn(stopBtn, "그만하기" + K("Esc"))) StopSetEarly();
        }

        /// <summary>세트 중 위쪽 가운데: 운동 이름·무게와 반복 수</summary>
        void DrawLiftHeader()
        {
            Rect hr = new Rect(270, 58, 420, 82);
            GUI.Box(hr, GUIContent.none, stPanel);
            GUI.Label(new Rect(hr.x, hr.y + 8, hr.width, 30), "<b>" + Ex.name + "  " + weight.ToString("0.#") + "kg</b>", stCenter);
            GUI.Label(new Rect(hr.x, hr.y + 38, hr.width, 40), "<size=30><b>" + repsDone + "</b></size> / " + targetReps + "회", stCenter);
        }

        /// <summary>세트 중 왼쪽 아래: 에너지·피로</summary>
        void DrawEnergyFatigue()
        {
            GUI.Box(new Rect(8, 466, 206, 68), GUIContent.none, stPanel);   // 배경 그림 위에서도 읽히게
            GUI.Label(new Rect(18, 472, 66, 26), "에너지", stSmall);
            Bar(new Rect(84, 477, 120, 16), s.energy / MaxEnergy, new Color(0.35f, 0.85f, 0.45f));
            GUI.Label(new Rect(18, 500, 186, 26), "피로 " + Mathf.RoundToInt(FatigueOf(Ex)), stSmall);
        }

        void DrawZone(Rect g, float c, float half, Color col)
        {
            float a = Mathf.Clamp01(c - half), b = Mathf.Clamp01(c + half);
            Fill(new Rect(g.x + a * g.width, g.y + 2, Mathf.Max(2f, (b - a) * g.width), g.height - 4), col);
        }

        const float ModalW = 580f;

        /// <summary>가운데 창. 높이는 줄 수에 맞춰 늘어난다 (글자가 커져도 아래 버튼과 겹치지 않게).</summary>
        Rect Modal(string title, List<string> lines)
        {
            float h = 70f + 90f;
            foreach (string l in lines) h += stLabel.CalcHeight(new GUIContent(l), ModalW - 60f) + 8f;
            h = Mathf.Clamp(h, 240f, VH - 12f);
            float y = Mathf.Clamp((VH - h) * 0.5f + 10f, 6f, VH - 6f - h);
            Rect r = new Rect((VW - ModalW) * 0.5f, y, ModalW, h);
            GUI.Box(r, GUIContent.none, stPanel);
            GUI.Label(new Rect(r.x, r.y + 14, r.width, 44), title, stBig);
            DrawLines(r, r.y + 70, lines);
            return r;
        }

        bool ModalButton(Rect r, string text)
        {
            return Btn(new Rect(r.center.x - 130, r.yMax - 76, 260, 62), text + K("Space"));
        }

        void DrawLines(Rect r, float y, List<string> lines)
        {
            foreach (string l in lines)
            {
                float h = stLabel.CalcHeight(new GUIContent(l), r.width - 60);
                GUI.Label(new Rect(r.x + 30, y, r.width - 60, h + 4), l, stLabel);
                y += h + 8;
            }
        }

        void DrawResult()
        {
            Rect r = Modal(resultTitle, resultLines);
            if (ModalButton(r, "확인")) CloseModal();
        }

        void DrawInjury()
        {
            var lines = new List<string>();
            lines.Add("<b>" + BodyPart.Names[hurtPart] + "</b>을(를) 다쳤다. <b>" + hurtDays + "일</b> 동안 관련 운동 불가.");
            lines.Add("<color=#b8b0d0>원인</color>");
            if (failWhy.Length > 0) lines.Add("· " + failWhy);
            foreach (string c in hurtCauses) lines.Add("· " + c);
            Rect r = Modal("<color=#ff5050>부상!</color>", lines);
            if (ModalButton(r, "끙…")) CloseModal();
        }

        void DrawSleep()
        {
            var lines = new List<string>();
            lines.Add("푹 잤다. 근육이 자랐다!");
            string g = "";
            for (int m = 0; m < Muscle.Count; m++)
                if (sleepGain[m] > 0.005f) g += (g.Length > 0 ? "   " : "") + Muscle.Names[m] + " <color=#8cff8c>+" + sleepGain[m].ToString("0.00") + "</color>";
            lines.Add(g.Length > 0 ? g : "<color=#b8b0d0>어제 운동을 안 해서 성장은 없다.</color>");
            lines.Add("어제 식사 " + sleptMeals + "/" + Balance.MealsPerDay + " → 성장 효율 " + Mathf.RoundToInt((0.55f + 0.15f * sleptMeals) * 100f) + "%");
            if (sleptRestDay) lines.Add("완전 휴식일 보너스: 피로가 크게 풀렸다.");
            lines.Add("에너지 완전 회복 (" + Mathf.CeilToInt(MaxEnergy) + ")");
            Rect r = Modal("DAY " + s.day + " 아침", lines);
            if (ModalButton(r, "운동 가자")) CloseModal();
        }

        void DrawHelp()
        {
            Rect r = new Rect(20, 10, 920, 520);
            GUI.Box(r, GUIContent.none, stPanel);
            GUI.Label(new Rect(r.x, r.y + 10, r.width, 44), "도움말", stBig);
            var lines = new List<string> {
                "운동을 고르고 무게·반복 수를 정한 뒤 시작한다.",
                "바늘이 <color=#8cff8c>초록</color>에 올 때 " + (touchUi ? "화면을 터치" : "Space·클릭") + ". 가운데일수록 좋다. <color=#ffb060>주황</color> = 자세 무너짐(부상↑), 바깥 = 실패.",
                "<b>벤치프레스</b>: 폰을 좌우로 <color=#8cff8c>기울여</color> 바를 수평으로, 줄어드는 원이 맞을 때 그쪽 <color=#8cff8c>화면을 터치</color>.",
                "무거울수록 어렵고, 힘이 다 빠지면 더 어렵다.",
                "<color=#ff7070>자기 한계보다 무거운 무게는 크게 다칠 수 있다.</color> 그날 첫 세트는 가볍게 워밍업!",
                "근육은 <b>잠잘 때</b> 자란다. 식사를 하면 더 많이 자란다.",
                "피로가 쌓이면 힘이 떨어지고 부상 위험이 커진다. 쉬는 날도 필요하다.",
                "목표: <color=#ffd84a>3대(벤치+스쿼트+데드) 1RM 합계 500kg</color>",
            };
            if (!touchUi) lines.Insert(3, "<color=#b8b0d0>PC: A/D로 기울이기, F/J로 원 치기</color>");   // 줄 끝에서 갈리지 않게 따로 한 줄
            DrawLines(r, r.y + 64, lines);

            bool armed = resetArmedT > 0f;
            if (Btn(new Rect(r.x + 20, r.yMax - 74, 200, 60), armed ? "<color=#ff8080>정말 초기화?</color>" : "처음부터"))
            {
                if (armed) ResetAll(); else resetArmedT = 3f;
            }
            if (Btn(new Rect(r.xMax - 240, r.yMax - 74, 220, 60), "닫기" + K("Space"))) mode = Mode.Gym;
        }

        void DrawGoal()
        {
            var lines = new List<string> {
                "DAY " + s.day + "에 3대 " + Total3.ToString("0") + "kg 달성!",
                "총 " + s.totalSets + "세트, 부상 " + s.injuriesTotal + "회.",
                "계속 운동해서 기록을 더 늘려 보자.",
            };
            Rect r = Modal("<color=#ffd84a>3대 500 달성!</color>", lines);
            if (ModalButton(r, "득근!")) CloseModal();
        }
    }
}
