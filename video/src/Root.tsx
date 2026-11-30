import React from "react";
import { Composition } from "remotion";
import { PRIX_DU_CHOC_PITCH, PrixDuChocPitch } from "./videos/PrixDuChocPitch";

export const RemotionRoot: React.FC = () => <Composition id="PrixDuChocPitch" component={PrixDuChocPitch} {...PRIX_DU_CHOC_PITCH} />;
