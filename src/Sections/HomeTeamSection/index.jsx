import Button from "@components/Button";
import Reveal from "@components/Reveal";
import SectionHeader from "@components/SectionHeader";
import StudioPhoto from "@components/StudioPhoto";
import { STUDIO_PHOTOS } from "@/constants/studioPhotos";
import styles from "./index.module.css";

const TEAM_PHOTO_WIDTH = 7743;
const TEAM_PHOTO_HEIGHT = 5165;
const TEAM_PHOTO_SIZES = "(max-width: 900px) 100vw, (max-width: 1920px) 760px, 42vw";

const HomeTeamSection = () => (
  <section className={styles.section} aria-labelledby="home-team-heading">
    <div className={styles.inner}>
      <div className={styles.content}>
        <SectionHeader
          isOnDark
          eyebrow="Our people"
          title="The team behind every project"
          titleId="home-team-heading"
          intro="Meet the engineers, laboratory technicians, and office staff of Garbia Group who deliver our site investigations, soil tests, and foundation works."
        />
        <Button to="/about" variant="ghost" hasArrow>
          More about Garbia Group
        </Button>
      </div>

      <Reveal delay={150} className={styles.frame}>
        <StudioPhoto
          photoPath={STUDIO_PHOTOS.teamGroup}
          alt="The Garbia Group team in formal attire during a studio photo session"
          width={TEAM_PHOTO_WIDTH}
          height={TEAM_PHOTO_HEIGHT}
          sizes={TEAM_PHOTO_SIZES}
          className={styles.photo}
        />
      </Reveal>
    </div>
  </section>
);

export default HomeTeamSection;
