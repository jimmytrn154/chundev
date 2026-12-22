import Image from "next/image";
import Carousel from "@/components/Carousel";
import WorkLinks from "@/components/WorkLinks";
import { projects } from "@/lib/data";

export default function Projects() {
  return (
    <section id="projects" className="block">
      <Carousel title="Projects" count={projects.length}>
        {/* Three identical sets, see Carousel. Only the middle one is announced and tabbable. */}
        {[0, 1, 2].map((set) => (
          <ul className="carousel-set" key={set} aria-hidden={set !== 1}>
            {projects.map((project) => (
              <li className="project" key={project.title}>
                <div className="project-image">
                  <Image
                    src={project.image}
                    alt={project.imageAlt ?? `${project.title} preview`}
                    fill
                    sizes="(max-width: 899px) 84vw, 660px"
                  />
                </div>
                <h3>{project.title}</h3>
                <p>{project.description}</p>
                <p className="muted">{project.tech.join(", ")}</p>
                <WorkLinks {...project} tabIndex={set === 1 ? undefined : -1} />
              </li>
            ))}
          </ul>
        ))}
      </Carousel>
    </section>
  );
}
