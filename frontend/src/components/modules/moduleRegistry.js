import {lazy} from 'react';
export const moduleRegistry={
  creation:lazy(()=>import('../../pages/CreationStudio.jsx')),
  assistant:lazy(()=>import('../../pages/AIAssistant.jsx')),
  studio:lazy(()=>import('../../pages/Studio.jsx')),
  editor:lazy(()=>import('../../pages/ModelEditor.jsx')),
  library:lazy(()=>import('../../pages/ModelLibrary.jsx')),
  nano:lazy(()=>import('../../pages/NanoStudio.jsx')),
  inspector:lazy(()=>import('../../pages/DeepInspector.jsx')),
  gesture:lazy(()=>import('../../pages/GestureAcademy.jsx')),
  voice:lazy(()=>import('../../pages/VoiceAcademy.jsx')),
  lighting:lazy(()=>import('../../pages/LightingStudio.jsx')),
  rooms:lazy(()=>import('../../pages/CrewRooms.jsx')),
  collaboration:lazy(()=>import('../../pages/CollaborationTools.jsx')),
  history:lazy(()=>import('../../pages/SceneHistory.jsx')),
  models:lazy(()=>import('../../pages/MyModels.jsx')),
  settings:lazy(()=>import('../../pages/Settings.jsx')),
};
