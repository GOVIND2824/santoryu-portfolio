import { notFound } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Mail,
  Github,
  Linkedin,
} from "lucide-react";
import {
  chapters,
  skills,
  training,
  work,
  internships,
  email,
  github,
  linkedin,
} from "@/lib/content";
import Arsenal from "@/components/Arsenal";
type Props = { params: Promise<{ chapter: string }> };
export function generateStaticParams() {
  return chapters.map(([chapter]) => ({ chapter }));
}
export async function generateMetadata({ params }: Props) {
  const { chapter } = await params;
  return { title: chapters.find(([p]) => p === chapter)?.[2] };
}
export default async function Chapter({ params }: Props) {
  const { chapter } = await params;
  const index = chapters.findIndex(([slug]) => slug === chapter);
  if (index < 0) notFound();
  const [, title, label] = chapters[index];
  const next = chapters[index + 1];
  return (
    <article className={"chapterInner " + chapter}>
      <div className="eyebrow">
        0{index + 1} <span /> {label}
      </div>
      <h1>{title}</h1>
      {chapter === "about" && (
        <>
          <p className="lead">
            I’m Govind Aggarwal. I grew up in New Delhi and completed my
            B.Sc. in Computer Science and Mathematics at CHRIST University
            in Bengaluru.
          </p>
          <p>
            Outside the lab, I worked on design and review for VISMAYA,
            joined the Vinculum design team, and placed second in
            inter-college basketball.
          </p>
          <h2>Education</h2>
          <p>
            <strong>CHRIST (Deemed to be University), Bengaluru</strong>
            <br />
            B.Sc. Computer Science and Mathematics
            <br />
            July 2023 to December 2026
          </p>
          <h2 id="skills">Technical skills</h2>
          <Rows items={skills} />
          <h2 id="training">Certifications & training</h2>
          <Rows items={training} />
          <h2>Languages</h2>
          <p>English, Hindi, German (A1) and Sanskrit</p>
        </>
      )}
      {chapter === "experience" && (
        <>
          {internships.map(({ company, role, when, project, description }, i) => (
            <section key={company} id={i ? "nullclass" : "foundation"}>
              <div className="eyebrow">{when} · Bengaluru</div>
              <h2>{company}</h2>
              <strong>{role}</strong>
              <p>{description}</p>
              <div className="projectLinks">
                <Link
                  className="textLink"
                  href={"/projects#" + (i ? "community" : "cuesg")}
                >
                  {work[project].title}
                  <ArrowRight size={17} />
                </Link>
                <ProjectLinks project={work[project]} />
              </div>
            </section>
          ))}
        </>
      )}
      {chapter === "projects" && (
        <div className="projectList">
          {work.map(({ title, text, type, stack }, i) => (
            <details
              name="projects"
              open={i === 0}
              key={title}
              id={
                [
                  "network",
                  "cuesg",
                  "qualiflow",
                  "matcher",
                  "community",
                  "galaxy",
                  "design",
                ][i]
              }
            >
              <summary>
                <small>0{i + 1}</small>
                <h2>{title}</h2>
                <ChevronDown />
              </summary>
              <div className="projectBody">
                <strong>{type}</strong>
                <p>{text}</p>
                <p className="tech">{stack}</p>
                {i === 0 && (
                  <Link className="textLink" href="/arsenal#enma">
                    Simulation results <ArrowRight size={17} />
                  </Link>
                )}
                <div className="projectLinks">
                  <ProjectLinks project={work[i]} />
                </div>
              </div>
            </details>
          ))}
        </div>
      )}
      {chapter === "arsenal" && <Arsenal />}
      {chapter === "contact" && (
        <>
          <p className="lead">
            I’m open to roles in software development, applied AI and data analytics.
            Tell me what you’re building.
          </p>
          <div className="contactList">
            {[
              [email, "mailto:" + email],
              ["LinkedIn", linkedin],
              ["GitHub", github],
            ].map(([label, url], i) => {
              const Icon = [Mail, Linkedin, Github][i];
              return (
                <a
                  href={url}
                  key={url}
                  target={i ? "_blank" : undefined}
                  rel="noreferrer"
                >
                  <Icon size={22} />
                  {label}
                  <ArrowUpRight size={22} />
                </a>
              );
            })}
          </div>
          <p>New Delhi &nbsp; / &nbsp; Bengaluru, India</p>
        </>
      )}
      <Link className="next" href={next ? "/" + next[0] : "/"}>
        {next ? next[1] : "Back to deck"}
        <ArrowRight size={22} />
      </Link>
    </article>
  );
}
function ProjectLinks({ project }: { project: (typeof work)[number] }) {
  const { title, site, repo } = project;
  return (
    <>
      {site && (
        <a className="textLink" href={site} target="_blank" rel="noreferrer"
          aria-label={title + " live site"}>
          Live site <ArrowUpRight size={17} />
        </a>
      )}
      {repo && (
        <a className="textLink" href={github + "/" + repo} target="_blank" rel="noreferrer"
          aria-label={title + " repository on GitHub"}>
          Repository <ArrowUpRight size={17} />
        </a>
      )}
    </>
  );
}

function Rows({ items }: { items: string[][] }) {
  return (
    <dl>
      {items.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}
