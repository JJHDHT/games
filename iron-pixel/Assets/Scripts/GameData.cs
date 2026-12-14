using System;

namespace IronPixel
{
    /// <summary>밸런스 숫자는 전부 여기서 조절.</summary>
    public static class Balance
    {
        public const float BaseGain = 0.15f;            // 반복 1회당 근성장 기본값
        public const float FatigueStrengthLoss = 0.35f; // 피로 100일 때 1RM이 35% 감소
        public const float MealEnergy = 15f;
        public const int MealsPerDay = 3;
        public const float GoalTotal = 500f;            // 3대 500
    }

    public static class Muscle
    {
        public const int Chest = 0, Back = 1, Legs = 2, Arms = 3, Count = 4;
        public static readonly string[] Names = { "가슴", "등", "하체", "팔" };
    }

    public static class BodyPart
    {
        public const int Shoulder = 0, Knee = 1, LowerBack = 2, Elbow = 3, Count = 4;
        public static readonly string[] Names = { "어깨", "무릎", "허리", "팔꿈치" };
    }

    public enum Pose { Idle, Bench, Squat, Deadlift, Curl }

    public class Exercise
    {
        public string name;
        public string desc;
        public Pose pose;
        public float[] coef;    // 근력 스탯 → 1RM 계수 (Muscle 순서)
        public float[] train;   // 어느 근육이 얼마나 자극받는지
        public float[] injury;  // 부상 부위 확률 가중치 (BodyPart 순서)
        public float minWeight;
        public float startWeight;
        public bool startsAtTop; // 데드리프트만 바닥에서 시작

        public float OneRepMax(float[] stat)
        {
            float v = 0f;
            for (int i = 0; i < Muscle.Count; i++) v += coef[i] * stat[i];
            return v;
        }
    }

    [Unity.Scripting.LifecycleManagement.NoAutoStaticsCleanup]
    public static class Exercises
    {
        public const int Bench = 0, Squat = 1, Deadlift = 2, Curl = 3, Count = 4;

        public static readonly Exercise[] All =
        {
            new Exercise {
                name = "벤치프레스", desc = "가슴·팔  |  위험 부위: 어깨", pose = Pose.Bench,
                coef = new[] { 0.75f, 0f, 0f, 0.45f }, train = new[] { 0.7f, 0f, 0f, 0.3f },
                injury = new[] { 0.8f, 0f, 0f, 0.2f }, minWeight = 20f, startWeight = 20f, startsAtTop = true },
            new Exercise {
                name = "스쿼트", desc = "하체·등  |  위험 부위: 무릎, 허리", pose = Pose.Squat,
                coef = new[] { 0f, 0.3f, 1f, 0f }, train = new[] { 0f, 0.2f, 0.8f, 0f },
                injury = new[] { 0f, 0.6f, 0.4f, 0f }, minWeight = 20f, startWeight = 20f, startsAtTop = true },
            new Exercise {
                name = "데드리프트", desc = "등·하체  |  위험 부위: 허리", pose = Pose.Deadlift,
                coef = new[] { 0f, 0.9f, 0.6f, 0f }, train = new[] { 0f, 0.6f, 0.4f, 0f },
                injury = new[] { 0f, 0f, 1f, 0f }, minWeight = 20f, startWeight = 40f, startsAtTop = false },
            new Exercise {
                name = "바벨 컬", desc = "팔  |  위험 부위: 팔꿈치", pose = Pose.Curl,
                coef = new[] { 0f, 0f, 0f, 1f }, train = new[] { 0f, 0f, 0f, 1f },
                injury = new[] { 0f, 0f, 0f, 1f }, minWeight = 10f, startWeight = 10f, startsAtTop = true },
        };
    }

    [Serializable]
    public class SaveData
    {
        public int day = 1;
        public float[] stat = { 30f, 35f, 45f, 18f };   // 가슴 등 하체 팔
        public float stamina = 40f;                       // 최대 에너지 = 60 + 체력
        public float energy = 100f;
        public float[] fatigue = new float[Muscle.Count];
        public float[] pending = new float[Muscle.Count]; // 자고 나면 반영될 근성장
        public int[] injuryDays = new int[BodyPart.Count];
        public int meals;
        public int setsToday;
        public bool[] warmedUp = new bool[Exercises.Count];
        public float[] lastWeight = new float[Exercises.Count];
        public float[] bestE1RM = new float[Exercises.Count];
        public float[] bestWeight = new float[Exercises.Count];
        public int[] bestWeightReps = new int[Exercises.Count];
        public int totalSets;
        public int injuriesTotal;
        public bool clearedGoal;

        public bool IsValid()
        {
            return stat != null && stat.Length == Muscle.Count
                && fatigue != null && fatigue.Length == Muscle.Count
                && pending != null && pending.Length == Muscle.Count
                && injuryDays != null && injuryDays.Length == BodyPart.Count
                && warmedUp != null && warmedUp.Length == Exercises.Count
                && lastWeight != null && lastWeight.Length == Exercises.Count
                && bestE1RM != null && bestE1RM.Length == Exercises.Count
                && bestWeight != null && bestWeight.Length == Exercises.Count
                && bestWeightReps != null && bestWeightReps.Length == Exercises.Count;
        }
    }
}
