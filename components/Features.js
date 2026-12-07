/*
 * From Uiverse.io by Smit-Prajapati - https://uiverse.io/Smit-Prajapati/smart-liger-5
 * MIT License, Copyright (c) Smit-Prajapati (Smit Prajapati)
 */

import Link from 'next/link';
import Icon from '@/components/Icon';

const features = [
  {
    tag: '01',
    title: 'Know your grower',
    description: 'Every farm profile tells you who produced your food, where it came from, and what makes it special.',
    href: '/farmers',
    cta: 'Meet farmers',
    icons: ['farmer', 'location', 'award'],
  },
  {
    tag: '02',
    title: 'Buy what is in season',
    description: 'Browse real listings published by local farmers instead of a fixed catalogue of placeholder products.',
    href: '/products',
    cta: 'Browse products',
    icons: ['leaf', 'spark', 'cart'],
  },
  {
    tag: '03',
    title: 'Keep value local',
    description: 'A direct connection gives customers fresher choices and farmers more control over pricing.',
    href: '/register',
    cta: 'Join marketplace',
    icons: ['shield', 'check', 'store'],
  },
];

export default function Features() {
  return (
    <section className="bg-[#e5f7e8] px-4 py-20 sm:py-28">
      <div className="section-wrap">
        <div className="grid lg:grid-cols-[0.8fr_1.2fr] gap-10 lg:gap-20 items-end">
          <div>
            <span className="eyebrow text-[#155d38]">Why Farm Fresh</span>
            <h2 className="section-title mt-6 text-[#10251a]">Food feels different when you know its story.</h2>
          </div>
          <p className="text-lg sm:text-xl leading-relaxed text-[#40564a] max-w-2xl lg:justify-self-end">
            The marketplace turns anonymous grocery shopping into a relationship between nearby farms and the people they feed.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-7 mt-14">
          {features.map((feature, index) => (
            <div
              key={feature.title}
              className={`uiverse-card-parent ${index === 1 ? 'md:-translate-y-4' : ''}`}
            >
              <article className="uiverse-card">
                <div className="uiverse-card-logo" aria-hidden="true">
                  <span className="uiverse-card-circle uiverse-card-circle1" />
                  <span className="uiverse-card-circle uiverse-card-circle2" />
                  <span className="uiverse-card-circle uiverse-card-circle3" />
                  <span className="uiverse-card-circle uiverse-card-circle4" />
                  <span className="uiverse-card-circle uiverse-card-circle5">{feature.tag}</span>
                </div>

                <div className="uiverse-card-glass" aria-hidden="true" />

                <div className="uiverse-card-content">
                  <h3 className="uiverse-card-title">{feature.title}</h3>
                  <p className="uiverse-card-text">{feature.description}</p>
                </div>

                <div className="uiverse-card-bottom">
                  <div className="uiverse-card-actions" aria-hidden="true">
                    {feature.icons.map((iconName) => (
                      <span key={iconName} className="uiverse-card-action-btn">
                        <Icon name={iconName} className="w-3.5 h-3.5" />
                      </span>
                    ))}
                  </div>
                  <Link href={feature.href} className="uiverse-card-view-more">
                    <span className="uiverse-card-view-more-btn">{feature.cta}</span>
                    <svg
                      className="uiverse-card-view-more-svg"
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="m9 6 6 6-6 6" />
                    </svg>
                  </Link>
                </div>
              </article>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
