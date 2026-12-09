import styles from "./page.module.scss";
import Hero from "./(compoents)/hero/hero";
import Projects from "./(compoents)/projects/projects";
import TechnologyStack from "./(compoents)/stack/stack";
import Resume from "./(compoents)/resume/resume";
import Footer from "./(compoents)/footer/footer";
import WebMcp from "./(compoents)/webMcp/webMcp";
import { personJsonLd } from "./(helpers)/profile";

export default function Home() {
  return (
    <div className={styles.page}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd()) }}
      />
      <WebMcp />
      <Hero />
      <Projects />
      <TechnologyStack />
      <Resume />
      <Footer />
    </div>
  );
}
