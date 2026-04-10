import React from 'react';
import HeroSection from '../components/HeroSection';
import FeatureSection from '../components/FeatureSection';
import AudienceReviewsSection from '../components/AudienceReviewsSection';
import TrailerSection from '../components/TrailerSection';

const Home = () => {
  return (
    <main className="bg-[linear-gradient(180deg,#fff8f1_0%,#ffffff_18%,#fffdfa_52%,#ffffff_100%)]">
      <HeroSection />
      <FeatureSection/>
      <AudienceReviewsSection />
      <TrailerSection/>
    </main>
  )
}

export default Home;
