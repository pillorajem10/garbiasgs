export const pageLoaders = {
  Home: () => import("@pages/Home"),
  About: () => import("@pages/About"),
  History: () => import("@pages/History"),
  Services: () => import("@pages/Services"),
  Contact: () => import("@pages/Contact"),
  MissionVision: () => import("@pages/MissionVision"),
  Location: () => import("@pages/Location"),
  Projects: () => import("@pages/Projects"),
  Program: () => import("@pages/Program"),
  ServiceDetail: () => import("@pages/ServiceDetail"),
  DefaultPage: () => import("@pages/DefaultPage"),
};
