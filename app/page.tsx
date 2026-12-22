import Background from "@/components/Background";
import Contact from "@/components/Contact";
import Hero from "@/components/Hero";
import Projects from "@/components/Projects";
import SelectedWork from "@/components/SelectedWork";
import SignalField from "@/components/SignalField";
import Story from "@/components/Story";
import { profile } from "@/lib/data";

export default function Home() {
  return (
    <>
      <SignalField photo={profile.photo} name="Chương" />
      <Hero />
      <main>
        <Story />
        <div className="paper gutter">
          <SelectedWork />
          <Projects />
          <Background />
        </div>
      </main>
      <Contact />
    </>
  );
}
