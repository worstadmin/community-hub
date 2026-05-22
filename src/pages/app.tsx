import { Context, Devvit, useState } from "@devvit/public-api";
import { Route, RouteParams } from "../types/page.js";
import { adminUserNames } from "../constants.js";
import { PinPost } from "../api/PinPost.js";
import { AppWrapper } from "../components/AppWrapper.js";
import { Schema } from "../api/Schema.js";
import { z } from "zod";
import { AdminPage } from "./admin.js";
import { AdminConfigurePage } from "./adminConfigure.js";
import { FrequentlyAskedQuestionsPage } from "./frequentlyAskedQuestions.js";
import { HomePage } from "./home.js";
import { PinDetailPage } from "./pinDetail.js";
import { WelcomePage } from "./welcome.js";

const getPageForRoute = (route: Route) => {
  switch (route) {
    case "home":
      return HomePage;
    case "admin":
      return AdminPage;
    case "admin:configure":
      return AdminConfigurePage;
    case "frequently_asked_questions":
      return FrequentlyAskedQuestionsPage;
    case "welcome":
      return WelcomePage;
    case "pin_detail":
      return PinDetailPage;
    default:
      throw new Error(`Unhandled route: ${route satisfies never}`);
  }
};

export const App: Devvit.CustomPostComponent = (context: Context) => {
  const { postId, reddit } = context;
  if (!postId) {
    throw new Error(`Cannot find post id from context?`);
  }

  const [pinPost, setPinPost] = useState<
    z.infer<(typeof Schema)["pinPostInstance"]>
  >(async () => {
    const svc = new PinPost(postId!, context);
    const pinPost = await svc.getPinPost();

    return pinPost;
  });

  const [[route, routeParams], setRouteConfig] = useState<[Route, RouteParams]>(
    () => {
      if (pinPost.status === "draft") {
        return ["welcome", {}];
      }

      return ["home", {}];
    }
  );

  let currentUserUsername = "";
  let isRMCAdmin = false;
  let isAdminCmty = false;
  let isModSupport = false;
  let isModNews = false;
  let isOwner = false;
  let isLoggedIn = false;
  let isDevvit = false;
  let isCoconaad = false;
  let isInsideMollywood = false;

  [currentUserUsername] = useState(async () => {
    if (!context.userId) {
      return "";
    } else {
      const user = await reddit.getCurrentUser();
      return user!.username;
    }
  });
  if (!context.userId) {
  } else {
    isLoggedIn = true;

    if (pinPost.owners.includes(currentUserUsername.toLowerCase())) {
      isOwner = true;
    }

    //special feature for RMC to retrieve call subscribers
    if (
      adminUserNames.includes(currentUserUsername.toLowerCase()) &&
      context.subredditId === "t5_2fe60r"
    ) {
      isRMCAdmin = true;
    }

    if (
      context.subredditId === "t5_2fe60r" ||
      context.subredditId === "t5_apix1y" ||
      context.subredditId === "t5_5wa5ww"
    ) {
      isAdminCmty = true;
      if (context.subredditId === "t5_5wa5ww") {
        isDevvit = true;
      }
    }
    if (
      context.subredditId === "t5_39009" ||
      context.subredditId === "t5_2zx5i" ||
      context.subredditId === "t5_5d02a6" ||
      context.subredditId === "t5_6k8r9p"
    ) {
      isModSupport = true;
    }
    if (context.subredditId === "t5_2ro4m") {
      isModNews = true;
    }
    if (context.subredditId === "t5_awcegx") {
      isCoconaad = true;
    }
    if (context.subredditId === "t5_60t43c") {
      isInsideMollywood = true;
    }
  }
  const navigate = (route: Route, params: RouteParams = {}) => {
    setRouteConfig([route, params]);
  };

  const updatePinPost: PinPost["updatePinPost"] = async (...args) => {
    const svc = new PinPost(postId!, context);
    const data = await svc.updatePinPost(...args);
    setPinPost(data);
    return data;
  };
  const updatePinPostPin: PinPost["updatePinPostPin"] = async (...args) => {
    const svc = new PinPost(postId!, context);
    const data = await svc.updatePinPostPin(...args);
    setPinPost(data);
    return data;
  };

  const clonePost: PinPost["clonePost"] = async (...args) => {
    const svc = new PinPost(postId!, context);
    const clone = await svc.clonePost(...args);
    return clone;
  };

  const Page = getPageForRoute(route);
  return (
    <AppWrapper
      borderColor={pinPost.primaryColor}
      showBorder={pinPost.showBorder}
    >
      <Page
        navigate={navigate}
        route={route}
        params={routeParams}
        context={context}
        pinPost={pinPost}
        isOwner={isOwner}
        isRMCAdmin={isRMCAdmin}
        isAdminCmty={isAdminCmty}
        isModSupport={isModSupport}
        isModNews={isModNews}
        isDevvit={isDevvit}
        isLoggedIn={isLoggedIn}
        isCoconaad={isCoconaad}
        isInsideMollywood={isInsideMollywood}
        currentUserUsername={currentUserUsername}
        pinPostMethods={{
          updatePinPost,
          updatePinPostPin,
          clonePost,
        }}
      />
    </AppWrapper>
  );
};
