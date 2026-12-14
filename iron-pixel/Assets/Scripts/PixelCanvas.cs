using UnityEngine;

namespace IronPixel
{
    /// <summary>저해상도 픽셀 버퍼. (0,0)이 왼쪽 아래, y는 위로 증가.</summary>
    public class PixelCanvas
    {
        public readonly int W, H;
        public readonly Texture2D Texture;
        readonly Color32[] buf;

        public PixelCanvas(int w, int h)
        {
            W = w; H = h;
            buf = new Color32[w * h];
            Texture = new Texture2D(w, h, TextureFormat.RGBA32, false);
            Texture.filterMode = FilterMode.Point;
            Texture.wrapMode = TextureWrapMode.Clamp;
        }

        public void Set(int x, int y, Color32 c)
        {
            if ((uint)x >= (uint)W || (uint)y >= (uint)H) return;
            int i = y * W + x;
            if (c.a == 255) buf[i] = c;
            else if (c.a > 0)
            {
                Color32 b = Color32.Lerp(buf[i], c, c.a / 255f);
                b.a = 255;
                buf[i] = b;
            }
        }

        public void Rect(int x, int y, int w, int h, Color32 c)
        {
            for (int yy = y; yy < y + h; yy++)
                for (int xx = x; xx < x + w; xx++)
                    Set(xx, yy, c);
        }

        public void Disk(float cx, float cy, int r, Color32 c)
        {
            int ix = Mathf.RoundToInt(cx), iy = Mathf.RoundToInt(cy);
            int lim = r * r + r;
            for (int dy = -r; dy <= r; dy++)
                for (int dx = -r; dx <= r; dx++)
                    if (dx * dx + dy * dy <= lim) Set(ix + dx, iy + dy, c);
        }

        /// <summary>두께 있는 선 (반지름 r의 원을 이어 그림).</summary>
        public void Line(Vector2 a, Vector2 b, int r, Color32 c)
        {
            float len = Vector2.Distance(a, b);
            int steps = Mathf.Max(1, Mathf.CeilToInt(len * 2f));
            for (int i = 0; i <= steps; i++)
            {
                Vector2 p = Vector2.Lerp(a, b, i / (float)steps);
                Disk(p.x, p.y, r, c);
            }
        }

        public Color32[] Snapshot() { return (Color32[])buf.Clone(); }

        public void Restore(Color32[] src) { System.Array.Copy(src, buf, buf.Length); }

        public void Apply()
        {
            Texture.SetPixels32(buf);
            Texture.Apply(false);
        }
    }
}
