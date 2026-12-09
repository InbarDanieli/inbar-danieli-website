import Image from "next/image";
import styles from "./projects.module.scss";
import { projects } from "@/app/(helpers)/projects";
import SectionTitle from "../sectionTitle/sectionTitle";

export default function Projects() {
  return (
    <div className={`${styles["projects-wrapper"]} wrapper have-padding`}>
      <SectionTitle title="My Projects" />
      <div className={styles["projects-list"]}>
        {projects.map((project, idx) => (
          <div className={styles["project-item"]} key={project.title + idx}>
            <a
              className={styles["project-link"]}
              href={project.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Image
                className={styles["project-image"]}
                alt={project.title}
                src={project.image}
                width={300}
                height={200}
              />
              <div className={styles["project-info"]}>
                <h3 className={`${styles["project-title"]} text-h4`}>
                  {project.title}
                </h3>
                <p className={styles["project-description"]}>
                  {project.description}
                </p>
              </div>
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}
