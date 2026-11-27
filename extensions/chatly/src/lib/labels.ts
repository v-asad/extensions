import { ArtifactType, Feature, isFeature } from "./contract";
import { FEATURES } from "./features";

export const getFeatureTitle = (feature: string) => (isFeature(feature) ? FEATURES[feature].title : "Chat");

export const ARTIFACT_TYPE_TITLES: Record<ArtifactType, string> = {
  [ArtifactType.SLIDES]: "Slides",
  [ArtifactType.IMAGE]: "Images",
  [ArtifactType.VIDEO]: "Videos",
  [ArtifactType.MUSIC]: "Music",
  [ArtifactType.DOC]: "Docs",
  [ArtifactType.SHEET]: "Sheets",
  [ArtifactType.GRAPH]: "Charts",
  [ArtifactType.SITE]: "Sites",
  [ArtifactType.WHITEBOARD]: "Whiteboards",
  [ArtifactType.RESEARCH]: "Research",
  [ArtifactType.OTHER]: "Other",
};

export const FEATURE_FILTERS = Object.values(Feature);
