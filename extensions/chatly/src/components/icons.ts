import { Color, Icon, Image } from "@raycast/api";
import { ArtifactType, Feature, isFeature, RunStatus } from "../lib/contract";

const FEATURE_ICONS: Record<Feature, Icon> = {
  [Feature.AGENT]: Icon.Bubble,
  [Feature.IMAGE]: Icon.Image,
  [Feature.VIDEO]: Icon.Video,
  [Feature.MUSIC]: Icon.Music,
  [Feature.DOCS]: Icon.Document,
  [Feature.SLIDES]: Icon.Paragraph,
  [Feature.SHEETS]: Icon.AppWindowGrid3x3,
  [Feature.GRAPHS]: Icon.BarChart,
  [Feature.RESEARCH]: Icon.MagnifyingGlass,
  [Feature.WHITEBOARD]: Icon.Pencil,
  [Feature.SITES]: Icon.Globe,
  [Feature.EXPLAINER_VIDEO]: Icon.FilmStrip,
  [Feature.RESUME]: Icon.Person,
  [Feature.CONTRACT]: Icon.Receipt,
  [Feature.TRIP]: Icon.Airplane,
  [Feature.ADS]: Icon.Megaphone,
};

export const getFeatureIcon = (feature: string): Image.ImageLike => ({
  source: isFeature(feature) ? FEATURE_ICONS[feature] : Icon.Bubble,
  tintColor: Color.Blue,
});

const ARTIFACT_ICONS: Record<ArtifactType, Icon> = {
  [ArtifactType.SLIDES]: Icon.Paragraph,
  [ArtifactType.IMAGE]: Icon.Image,
  [ArtifactType.VIDEO]: Icon.Video,
  [ArtifactType.MUSIC]: Icon.Music,
  [ArtifactType.DOC]: Icon.Document,
  [ArtifactType.SHEET]: Icon.AppWindowGrid3x3,
  [ArtifactType.GRAPH]: Icon.BarChart,
  [ArtifactType.SITE]: Icon.Globe,
  [ArtifactType.WHITEBOARD]: Icon.Pencil,
  [ArtifactType.RESEARCH]: Icon.MagnifyingGlass,
  [ArtifactType.OTHER]: Icon.Box,
};

export const getArtifactIcon = (type: string) =>
  (Object.values(ArtifactType) as string[]).includes(type) ? ARTIFACT_ICONS[type as ArtifactType] : Icon.Box;

export const RUN_STATUS_ICONS: Record<RunStatus, Image.ImageLike> = {
  [RunStatus.RUNNING]: { source: Icon.CircleProgress50, tintColor: Color.Blue },
  [RunStatus.NEEDS_INPUT]: { source: Icon.QuestionMarkCircle, tintColor: Color.Orange },
  [RunStatus.FINISHED]: { source: Icon.CheckCircle, tintColor: Color.Green },
  [RunStatus.FAILED]: { source: Icon.XMarkCircle, tintColor: Color.Red },
};
