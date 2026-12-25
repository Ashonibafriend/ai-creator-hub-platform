-- Load 18 draft paid resources (2 per lesson). Sam: run once in Supabase
-- SQL Editor. Idempotent (skips titles already present). Draft wording:
-- swap in exact recording prompts later from Admin.
do $$ begin create policy resources_admin_read on public.resources for select using (public.is_admin()); exception when duplicate_object then null; end $$;

insert into public.resources (lesson_id,kind,title,body) select id,$res$Prompt pack$res$,$res$Lesson 1 prompt pack — Talking Head Videos$res$,$res$1. **Character sheet:** "Create a character reference sheet of [a Nigerian man/woman, age, skin tone, hairstyle, outfit]. Front view, side view and close-up of the face, same person in all three, plain light background, photorealistic, natural skin texture."
2. **Scene still:** "[Paste your exact character description] sitting in [a bright modern office / studio with soft window light], looking directly at the camera, chest-up framing, calm confident expression, photorealistic, 9:16."
3. **Talking clip:** "The character speaks directly to camera and says: '[your script line]'. Natural lip movement matching the words, small head movements, blinking naturally, hands still, camera locked off, no zoom."
4. **Script helper (chat AI):** "Turn this idea into a 30-second talking-head script: [idea]. Hook in the first 3 seconds, one clear point, end with a simple call to action. Short spoken sentences, no stage directions."
5. **Consistency fix:** "Same character as the reference image, identical face, hairstyle and outfit. Only change: [the background / the outfit colour]. Do not change the face."$res$ from public.lessons where position=1 and not exists (select 1 from public.resources r where r.title=$res$Lesson 1 prompt pack — Talking Head Videos$res$);
insert into public.resources (lesson_id,kind,title,body) select id,$res$Guide$res$,$res$Lesson 1 checklist — Talking Head Videos$res$,$res$- [ ] One idea, one video. Script under 150 words for 60 seconds.
- [ ] Character description saved and reused word-for-word.
- [ ] Generate the still first; only animate a still you are happy with.
- [ ] One script line per clip — shorter clips lip-sync better.
- [ ] Captions on, music low under the voice, export 1080x1920.$res$ from public.lessons where position=1 and not exists (select 1 from public.resources r where r.title=$res$Lesson 1 checklist — Talking Head Videos$res$);
insert into public.resources (lesson_id,kind,title,body) select id,$res$Prompt pack$res$,$res$Lesson 2 prompt pack — UGC Videos$res$,$res$1. **Presenter:** "[Exact character description] at home in [a bright kitchen/bedroom], holding [product] up beside their face, smiling at the camera like a phone selfie video, natural daylight, photorealistic, 9:16."
2. **Speaking clip:** "The person talks to camera like a real customer review and says: '[line]'. Casual hand gestures, slight phone-camera movement, product stays clearly visible."
3. **Product close-up:** "Close-up of [product] in a hand, turning slowly so the label is readable, soft natural light, shallow depth of field, photorealistic."
4. **Script helper:** "Write a 30-second UGC script for [product]. Structure: hook problem → 'I tried this' → one result → soft recommendation. Sound like a real person, not an advert. Note: only claim results that are true."
5. **B-roll:** "Over-the-shoulder shot of hands using [product] on [surface], bright and clean, photorealistic, 9:16."$res$ from public.lessons where position=2 and not exists (select 1 from public.resources r where r.title=$res$Lesson 2 prompt pack — UGC Videos$res$);
insert into public.resources (lesson_id,kind,title,body) select id,$res$Guide$res$,$res$Lesson 2 checklist — UGC Videos$res$,$res$- [ ] Looks like a phone video, not a studio advert.
- [ ] Product visible in the first 3 seconds.
- [ ] Never present AI UGC as a real customer testimonial unless it is genuine and clearly represented.
- [ ] One benefit per video. Captions on. Export 1080x1920.$res$ from public.lessons where position=2 and not exists (select 1 from public.resources r where r.title=$res$Lesson 2 checklist — UGC Videos$res$);
insert into public.resources (lesson_id,kind,title,body) select id,$res$Prompt pack$res$,$res$Lesson 3 prompt pack — Product Demonstration / Comedy Skit$res$,$res$1. **Demo shot list (chat AI):** "Break this product demo into 5 shots: [product + main feature]. For each shot give: what the camera sees, what the hands do, and one spoken line."
2. **Demo clip:** "Close-up demonstration: hands [open/use] [product] step by step, clean bright background, product label readable, photorealistic, 9:16."
3. **Skit script helper:** "Write a 45-second comedy skit with 2 characters about [situation]. Setup in 5 seconds, escalation, punchline at the end. Dialogue only, label each speaker."
4. **Two-character scene:** "[Character A description] and [Character B description] in [location]. Only [A] speaks and says: '[line]'. [B]'s mouth stays completely still and closed, reacting with facial expression only."
5. **Reaction close-up:** "Close-up of [character description] reacting with [surprise/laughter], exaggerated but natural, looking slightly off camera."$res$ from public.lessons where position=3 and not exists (select 1 from public.resources r where r.title=$res$Lesson 3 prompt pack — Product Demonstration / Comedy Skit$res$);
insert into public.resources (lesson_id,kind,title,body) select id,$res$Guide$res$,$res$Lesson 3 checklist — Product Demonstration / Comedy Skit$res$,$res$- [ ] Demo: show the result first, then how it works.
- [ ] Skit: one funny situation, punchline last, no extra scenes.
- [ ] Only the assigned speaker talks; everyone else's mouth stays still.
- [ ] Sound effects and captions carry the comedy — add them in the edit.$res$ from public.lessons where position=3 and not exists (select 1 from public.resources r where r.title=$res$Lesson 3 checklist — Product Demonstration / Comedy Skit$res$);
insert into public.resources (lesson_id,kind,title,body) select id,$res$Prompt pack$res$,$res$Lesson 4 prompt pack — Cinematic Adverts$res$,$res$1. **Story concept (chat AI):** "Give me 3 cinematic advert concepts for [product/brand], 30 seconds each. Each: opening image, small story, product reveal, end line. No dialogue needed."
2. **Hero shot:** "Cinematic shot of [product] on [surface] in [location], dramatic side lighting, slow camera push-in, shallow depth of field, film still, photorealistic, 16:9."
3. **Lifestyle scene:** "[Character description] using [product] in [aspirational location], golden-hour light, cinematic colour, slow motion feel, photorealistic."
4. **Reveal:** "Camera slowly circles [product] as light sweeps across it, background dark and clean, premium advert style, photorealistic."
5. **End card text (for your editor):** "[Brand name] — [one-line promise]." Keep it to 6 words or fewer.$res$ from public.lessons where position=4 and not exists (select 1 from public.resources r where r.title=$res$Lesson 4 prompt pack — Cinematic Adverts$res$);
insert into public.resources (lesson_id,kind,title,body) select id,$res$Guide$res$,$res$Lesson 4 checklist — Cinematic Adverts$res$,$res$- [ ] Story first, product reveal near the end.
- [ ] Same lighting/colour mood in every shot.
- [ ] Music and sound design do half the work — budget edit time for them.
- [ ] End card: logo + one line, held for 2 seconds.$res$ from public.lessons where position=4 and not exists (select 1 from public.resources r where r.title=$res$Lesson 4 checklist — Cinematic Adverts$res$);
insert into public.resources (lesson_id,kind,title,body) select id,$res$Prompt pack$res$,$res$Lesson 5 prompt pack — Short Drama$res$,$res$1. **Story outline (chat AI):** "Outline a short drama episode about [theme: love/betrayal/family/suspense]. 6 scenes. Each scene: location, who is present, what changes. End on a cliffhanger."
2. **Character bible (chat AI):** "Create a character bible for [name]: age, face, hairstyle, outfit, voice tone, personality — written as one description paragraph I can paste into every image prompt unchanged."
3. **Scene still:** "[Exact character description] in [location], [emotion], cinematic lighting, photorealistic, 9:16."
4. **Dialogue clip:** "Only [character] speaks and says: '[line]'. Everyone else's mouths stay completely still and closed. Camera [close-up / over-the-shoulder], natural expressions."
5. **Cliffhanger close-up:** "Extreme close-up of [character description], [shocked/angry/tearful] expression, dramatic light, hold the moment, photorealistic."$res$ from public.lessons where position=5 and not exists (select 1 from public.resources r where r.title=$res$Lesson 5 prompt pack — Short Drama$res$);
insert into public.resources (lesson_id,kind,title,body) select id,$res$Guide$res$,$res$Lesson 5 checklist — Short Drama$res$,$res$- [ ] Character bible written before generating anything; paste it unchanged every time.
- [ ] One distinct starting image per clip — never reuse the same frame twice.
- [ ] Speaker order decided per clip; non-speakers silent and still-mouthed.
- [ ] End every episode on a question the viewer needs answered.$res$ from public.lessons where position=5 and not exists (select 1 from public.resources r where r.title=$res$Lesson 5 checklist — Short Drama$res$);
insert into public.resources (lesson_id,kind,title,body) select id,$res$Prompt pack$res$,$res$Lesson 6 prompt pack — 3D Cartoons$res$,$res$1. **Character design:** "3D animated character: [a young Nigerian girl/boy, hairstyle, outfit, big expressive eyes], Pixar-style render, full body, plain background, character sheet with front and side views."
2. **Scene:** "[Exact character description] in [a colourful classroom/market/street], 3D animation style, bright soft lighting, 9:16."
3. **Action clip:** "The 3D character [waves / dances / runs and jumps], smooth animation, expressive face, camera slowly pushes in."
4. **Speaking clip:** "The 3D character speaks to camera and says: '[line]'. Clear lip movement, cheerful expression, head tilts naturally."
5. **Style lock:** "Same 3D character, identical face, hair and outfit as the reference. Only change the background to [new location]."$res$ from public.lessons where position=6 and not exists (select 1 from public.resources r where r.title=$res$Lesson 6 prompt pack — 3D Cartoons$res$);
insert into public.resources (lesson_id,kind,title,body) select id,$res$Guide$res$,$res$Lesson 6 checklist — 3D Cartoons$res$,$res$- [ ] Lock the character sheet first; reuse the exact description.
- [ ] Bright, simple backgrounds keep the character readable on phones.
- [ ] Short clips, big expressions — subtlety gets lost at this size.$res$ from public.lessons where position=6 and not exists (select 1 from public.resources r where r.title=$res$Lesson 6 checklist — 3D Cartoons$res$);
insert into public.resources (lesson_id,kind,title,body) select id,$res$Prompt pack$res$,$res$Lesson 7 prompt pack — Videos with Voice-over / YouTube Videos$res$,$res$1. **Script helper (chat AI):** "Write a [5]-minute YouTube voice-over script about [topic]. Strong hook in the first 15 seconds, clear sections with transitions, end with a question for the comments. Spoken style, short sentences."
2. **Scene image per sentence:** "Cinematic image illustrating: [sentence]. [Style: photorealistic / illustration], no text in the image, 16:9."
3. **B-roll clip:** "Slow cinematic movement over [scene], [mood] lighting, no people speaking, photorealistic, 16:9."
4. **Thumbnail concept (chat AI):** "Give me 3 thumbnail ideas for a video titled '[title]'. Each: main subject, facial expression, 3 words of text maximum, background colour."
5. **Title helper:** "Give me 10 YouTube titles for [topic]. Curiosity without lying about the content. Under 60 characters each."$res$ from public.lessons where position=7 and not exists (select 1 from public.resources r where r.title=$res$Lesson 7 prompt pack — Videos with Voice-over / YouTube Videos$res$);
insert into public.resources (lesson_id,kind,title,body) select id,$res$Guide$res$,$res$Lesson 7 checklist — Videos with Voice-over / YouTube Videos$res$,$res$- [ ] Script finished and read aloud before generating any visuals.
- [ ] One visual per sentence/idea — never leave a still sitting too long.
- [ ] Voice clear and front; music well underneath.
- [ ] Thumbnail and title decided before upload, not after.$res$ from public.lessons where position=7 and not exists (select 1 from public.resources r where r.title=$res$Lesson 7 checklist — Videos with Voice-over / YouTube Videos$res$);
insert into public.resources (lesson_id,kind,title,body) select id,$res$Prompt pack$res$,$res$Lesson 8 prompt pack — Videos with Music for Adverts$res$,$res$1. **Music brief (music AI):** "[Genre: upbeat Afrobeats/pop/corporate], [tempo] BPM, [mood], instrumental, no vocals, builds to a lift at [15] seconds, clean ending for an advert."
2. **Beat-matched cuts (chat AI):** "Here is my advert script: [script]. Mark where the cuts should land on the beat and which line each shot carries."
3. **Product rhythm shots:** "Quick clean shots of [product] from 3 angles, bright background, each shot 1 second, premium advert style, photorealistic."
4. **Lifestyle montage:** "[Character description] enjoying [product] in [location], joyful energy, sunlight, movement in every shot, photorealistic, 9:16."
5. **Voice line over music:** "Warm confident voice says: '[brand line]' over the music lift." (Record/generate separately, mix in the edit.)$res$ from public.lessons where position=8 and not exists (select 1 from public.resources r where r.title=$res$Lesson 8 prompt pack — Videos with Music for Adverts$res$);
insert into public.resources (lesson_id,kind,title,body) select id,$res$Guide$res$,$res$Lesson 8 checklist — Videos with Music for Adverts$res$,$res$- [ ] Choose the music before editing; cut on the beat.
- [ ] One message, repeated visually — music carries the feeling.
- [ ] Check you have the right to use the track commercially.
- [ ] End on the logo + brand line as the music resolves.$res$ from public.lessons where position=8 and not exists (select 1 from public.resources r where r.title=$res$Lesson 8 checklist — Videos with Music for Adverts$res$);
insert into public.resources (lesson_id,kind,title,body) select id,$res$Prompt pack$res$,$res$Lesson 9 prompt pack — Animation (Motion Graphics)$res$,$res$1. **Explainer outline (chat AI):** "Break [topic/product] into a 30-second motion-graphics explainer: 6 scenes, each with on-screen text (max 5 words) and what animates."
2. **Icon/asset image:** "Flat vector-style illustration of [object], [brand colours: white and deep brown], clean shapes, no text, plain background."
3. **Logo animation brief (for your editor/AI tool):** "[Logo] draws itself in over 1.5 seconds, [brown] on white, soft ease-out, then the tagline fades in below."
4. **Text animation:** "Bold text '[word]' scales in with a slight bounce, white background, deep brown letters, clean modern sans-serif."
5. **Scene transition:** "Smooth wipe transition using [brand colour] shapes sweeping across the screen, 0.5 seconds, clean and premium."$res$ from public.lessons where position=9 and not exists (select 1 from public.resources r where r.title=$res$Lesson 9 prompt pack — Animation (Motion Graphics)$res$);
insert into public.resources (lesson_id,kind,title,body) select id,$res$Guide$res$,$res$Lesson 9 checklist — Animation (Motion Graphics)$res$,$res$- [ ] Few words on screen, big and readable on a phone.
- [ ] One animation idea per scene; consistency beats variety.
- [ ] Brand colours only — white and your brown keep it premium.
- [ ] Export with captions burned in for silent viewing.$res$ from public.lessons where position=9 and not exists (select 1 from public.resources r where r.title=$res$Lesson 9 checklist — Animation (Motion Graphics)$res$);

select count(*) as resources_loaded from public.resources;
