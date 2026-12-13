// Vercel serverless entry for POST /api/story.
// Static files in public/ are served by Vercel directly (see vercel.json).
import { generateStory } from "../lib/story-core.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "POST only" });
  }
  try {
    const story = await generateStory(req.body || {}, process.env);
    return res.status(200).json(story);
  } catch {
    return res.status(500).json({ error: "story generation failed" });
  }
}
