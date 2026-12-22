import {
  about,
  education,
  experience,
  honors,
  news,
  researchInterests,
  skillGroups,
} from "@/lib/data";

const range = (date: string) => date.replace(" - ", " – ");

export default function Background() {
  return (
    <section id="experience" className="block">
      <h2 className="display section-title">Background</h2>
      <div className="background-intro">
        <p>{about}</p>
        <p>{researchInterests.statement}</p>
      </div>
      <div className="background">
        <div>
          <h3>Experience</h3>
          <ul className="rows">
            {experience.map((item) => (
              <li key={item.company}>
                <h4>{item.role}</h4>
                <p className="muted">
                  {item.company}
                  <br />
                  {range(item.date)}
                </p>
                <ul className="bullets">
                  {item.bullets.map((bullet) => (
                    <li key={bullet}>{bullet}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3>Education</h3>
          <ul className="rows">
            {education.map((item) => (
              <li key={item.school}>
                <h4>{item.degree}</h4>
                <p className="muted">
                  {item.school}
                  <br />
                  {range(item.date)}
                </p>
                <p>{item.description}</p>
              </li>
            ))}
          </ul>
          <h3>Honors</h3>
          <ul className="rows">
            {honors.map((item) => (
              <li key={item.title}>
                <h4>{item.title}</h4>
                <p className="muted">
                  {item.event}
                  <br />
                  {item.date}
                </p>
              </li>
            ))}
          </ul>
          <h3>Skills</h3>
          <ul className="rows">
            {skillGroups.map((group) => (
              <li key={group.title}>
                <h4>{group.title}</h4>
                <p className="muted">{group.items.join(", ")}</p>
              </li>
            ))}
          </ul>
          <h3>News</h3>
          <ul className="rows">
            {news.map((item) => (
              <li key={item.date + item.text} className="news">
                <span className="muted">{item.date}</span>
                <span>
                  {item.text}
                  {item.url && (
                    <>
                      {" "}
                      <a href={item.url} target="_blank" rel="noreferrer">
                        Read the article
                      </a>
                    </>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
