# Dependency map

```
eng-amer-karim.vercel.app  (hub, Vercel, built from Codewithayansh-Rebuilds)
 |- reads eco/ecosystem.json  -> cards in the Ecosystem section
 |- embeds ~500 small projects from the same repo (same domain)
 |- private archive pages -> encrypted, opened with a passphrase
 `- links out to: GitHub Pages sites, Vercel sites, Colab notebooks

Each standalone project: its own GitHub repo -> GitHub Pages or Vercel
```

| Dependency | Used by | Notes |
|---|---|---|
| Google Fonts | most Arabic pages | needs internet, falls back to system fonts |
| Google Colab | educational labs (23 pages link to a notebook) | link only, no runtime coupling |
| cdnjs (Font Awesome) | template clones | pinned version |
| unpkg | Particle-Text-Morph | check pinned version |
| Supabase | chem-quiz-lab | leaderboard. Database changes need separate approval. |
| Vercel | hub plus 21 projects | deploys on push to the connected branch |
| GitHub Pages | 59 projects | deploys on push to the default branch |

No secret, token or private repo URL is written in this file.
