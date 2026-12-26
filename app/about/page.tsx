"use client";
export default function About(){
  const faqs:[string,string][]=[
    ["Is the course really free?","Yes. Create a free account and watch all 9 lessons. You only pay if you want the prompt packs, guides and community access."],
    ["What do I need to start?","A phone and internet access. The workflows in the lessons are designed so you can start with free AI tools and upgrade later if you choose."],
    ["I have never made a video before. Can I follow?","Yes. Every lesson starts from the definition, then the purpose, then the exact steps. Nothing assumes experience."],
    ["What is inside Resources + Community?","A prompt pack and a step-by-step guide for every lesson, plus the student community where members post results and help each other."],
    ["What is a cohort?","A group of students learning together for one month, with weekly teaching sessions with Sam, weekly tasks and feedback. It is for people who know they move faster with structure and other people around."],
    ["How do private lessons work?","You book a session, we meet online, and we work directly on your videos and questions."],
    ["Do you guarantee income?","No, and be careful with anybody who does. This platform teaches you how to create videos with AI. What you earn depends on your practice, your consistency and your market."],
  ];
  return <section><div className="wrap prose-page">
    <p className="eyebrow">About</p><h1>About Sam</h1>
    <p className="lead">I am Sam, a video creator in Nigeria. I create AI videos and short dramas, and I teach what I actually use.</p>
    <p>I built AI Creator Hub because many people want to create videos with AI but they are scattered — one tutorial here,
    one prompt there, no clear order. Here, everything is in one place: nine video types, one clear workflow for each,
    the prompts and guides to move faster, and a community of students learning together.</p>
    <p>Start with the free course. If it helps you, unlock the resources. If you want structure, join a cohort.
    If you want direct help, book a private lesson. That is the whole system — simple and honest.</p>
    <h2 style={{marginTop:36}}>Frequently asked questions</h2>
    <div className="faq-grid">{faqs.map(([q,a])=><div className="faq-item" key={q}><h3>{q}</h3><p>{a}</p></div>)}</div>
  </div></section>;
}
