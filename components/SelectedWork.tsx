import WorkLinks from "@/components/WorkLinks";
import { selectedWork } from "@/lib/data";

export default function SelectedWork() {
  return (
    <section id="work">
      <h2 className="display section-title">Selected work</h2>
      {selectedWork.map((item) => (
        <article className="work" key={item.title}>
          <div>
            <h3>{item.title}</h3>
            <p className="muted">{item.subtitle}</p>
          </div>
          <div>
            <p>{item.description}</p>
            <WorkLinks {...item} />
          </div>
          <div>
            <p className="work-result">{item.result}</p>
            <p className="muted">{item.resultLabel}</p>
          </div>
        </article>
      ))}
    </section>
  );
}
