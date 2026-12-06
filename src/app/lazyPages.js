import { lazy } from "react";

export const JerseyShowcase = lazy(() => import("../features/jersey-showcase/JerseyShowcase.jsx").then((module) => ({ default:module.JerseyShowcase })));
export const Squad = lazy(() => import("../features/squad/Squad.jsx").then((module) => ({ default:module.Squad })));
export const ClubIdentity = lazy(() => import("../features/club-identity/ClubIdentity.jsx").then((module) => ({ default:module.ClubIdentity })));
export const Honours = lazy(() => import("../features/honours/Honours.jsx").then((module) => ({ default:module.Honours })));
export const PartnershipSection = lazy(() => import("../features/partnerships/PartnershipSection.jsx").then((module) => ({ default:module.PartnershipSection })));
export const SocialHub = lazy(() => import("../features/social/SocialHub.jsx").then((module) => ({ default:module.SocialHub })));
export const MatchesPage = lazy(() => import("../pages/matches/MatchesPage.jsx"));
export const PenaltyPage = lazy(() => import("../pages/penalty/PenaltyPage.jsx"));
export const BuilderPage = lazy(() => import("../pages/builder/BuilderEntry.jsx"));
export const MatchDetailPage = lazy(() => import("../pages/matches/MatchDetailPage.jsx"));
export const SquadPage = lazy(() => import("../pages/squad/SquadPage.jsx"));
export const PlayerDetailPage = lazy(() => import("../pages/squad/PlayerDetailPage.jsx"));
export const HonoursPage = lazy(() => import("../pages/honours/HonoursPage.jsx"));
export const PartnershipsPage = lazy(() => import("../pages/partnerships/PartnershipsPage.jsx"));
