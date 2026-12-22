import { story } from "@/lib/data";

export default function Story() {
  return story.map((step, index) => (
    <section
      key={step.title}
      className={`step dark gutter tone-${step.tone}`}
      data-stage={index + 1}
      data-field-visible
    >
      <div>
        <h2 className="display">{step.title}</h2>
        <p>{step.text}</p>
        {step.note && <p className="step-note">{step.note}</p>}
      </div>
    </section>
  ));
}
