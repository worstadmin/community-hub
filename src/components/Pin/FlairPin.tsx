import { Devvit } from "@devvit/public-api";

import { Schema } from "../../api/Schema.js";
import { CommonPinProps } from "./common.js";
import { z } from "zod";
import { TextRenderer } from "../TextRenderer.js";
import { Page } from "../Page.js";
import { formatUrl } from "../../util.js";
import { maxHomepageLabelLength } from "../../constants.js";

type FlairPin = z.infer<(typeof Schema)["flairPin"]>;

export const FlairPin = ({
  pin,
  context,
  updatePinPostPin,
  isOwner,
  navigate,
  currentUserUsername,
  pinPost: {
    primaryColor: { light },
  },
}: CommonPinProps & { pin: FlairPin }) => {
  const editFlairPage = context.useForm(
    () => {
      const body1 = pin.body?.[0]?.children?.[0]?.text ?? "";
      const body2 = pin.body?.[1]?.children?.[0]?.text ?? "";
      const body3 = pin.body?.[2]?.children?.[0]?.text ?? "";

      return {
        fields: [
          {
            name: "pinTitle",
            label: `Homepage Button Text`,
            type: "string",
            defaultValue: pin.pinTitle,
            helpText: `Maximum ${maxHomepageLabelLength} characters`,
          },
          {
            name: "header",
            label: `H1`,
            type: "string",
            defaultValue: pin.header,
          },
          {
            name: "subheader",
            label: `H2`,
            type: "string",
            defaultValue: pin.subheader,
          },
          {
            name: "includeLink",
            label: `Use linkout rather than free-form text editor`,
            type: "boolean",
            defaultValue: pin.includeLink,
          },
          {
            name: "url",
            label: `Flair URL`,
            type: "string",
            defaultValue: pin.url ?? "",
          },
          // {
          //   name: "body1",
          //   label: `Line 1`,
          //   type: "string",
          //   defaultValue: body1,
          // },
          // {
          //   name: "body2",
          //   label: `Line 2`,
          //   type: "string",
          //   defaultValue: body2,
          // },
          // {
          //   name: "body3",
          //   label: `Line 3`,
          //   type: "string",
          //   defaultValue: body3,
          // },
        ],
        title: "Edit Flair Page",
        acceptLabel: "Save",
      };
    },
    async (data) => {
      const body: FlairPin["body"] = [];
      // if (data.body1) {
      //   body.push({
      //     type: "paragraph",
      //     children: [
      //       {
      //         type: "text",
      //         text: data.body1,
      //       },
      //     ],
      //   });
      // }
      // if (data.body2) {
      //   body.push({
      //     type: "paragraph",
      //     children: [
      //       {
      //         type: "text",
      //         text: data.body2,
      //       },
      //     ],
      //   });
      // }
      // if (data.body3) {
      //   body.push({
      //     type: "paragraph",
      //     children: [
      //       {
      //         type: "text",
      //         text: data.body3,
      //       },
      //     ],
      //   });
      // }

      if (data.pinTitle.length > maxHomepageLabelLength) {
        context.ui.showToast(`Too many characters for Homepage Button Text`);
        return;
      }
      await updatePinPostPin(pin.id, data);

      context.ui.showToast(`Your page has been updated! Refresh.`);
    }
  );

  const setUserFlair = context.useForm(
    () => {
      return {
        fields: [
          {
            name: "flair",
            label: `Input Flair`,
            type: "string",
          },
        ],
        title: "Add Your Flair",
        acceptLabel: "Save",
      };
    },
    async (data) => {
      if (currentUserUsername === "") {
        context.ui.showToast("You must be logged in to take this action");
        return;
      }
      const { reddit } = context;
      const currentSubreddit = await reddit.getCurrentSubreddit();
      const csF = await currentSubreddit.getUserFlairTemplates();
      for (const c of csF) {
      }
      const subName = currentSubreddit.name;
      const currentFlair = await (
        await reddit.getCurrentUser()
      ).getUserFlairBySubreddit(subName);
      const flairOptions = {
        subredditName: subName,
        text: data.flair,
        username: currentUserUsername,
      };
      if (currentFlair?.flairCssClass) {
        const flairOptionsCss = {
          subredditName: subName,
          text: data.flair,
          username: currentUserUsername,
          flairCssClass: currentFlair?.flairCssClass,
        };
        await reddit.setUserFlair(flairOptions);
        context.ui.showToast(`Your flair is being processed.`);
        return;
      }

      await reddit.setUserFlair(flairOptions);
      context.ui.showToast(`Your flair is being processed.`);
    }
  );

  const editPage: Devvit.Blocks.OnPressEventHandler = () => {
    context.ui.showForm(editFlairPage);
  };

  const settingsPage: Devvit.Blocks.OnPressEventHandler = () => {
    navigate("admin");
  };

  return (
    <Page>
      {isOwner && (
        <Page.Nav
          buttonStart={{
            buttonStartProps: { onPress: settingsPage, icon: "settings" },
            buttonStartText: "Settings",
          }}
          buttonEnd={{
            buttonEndProps: { onPress: editPage, icon: "edit" },
            buttonEndText: "Edit",
          }}
          bottomBorderColor={{
            light: light,
            dark: "black",
          }}
        />
      )}
      <Page.Content navigate={navigate}>
        <Page.ContentHeader>{pin.header}</Page.ContentHeader>
        <spacer size="small" />
        <Page.ContentSubHeader>{pin.subheader}</Page.ContentSubHeader>
        <spacer size={"medium"} />
        <hstack grow alignment="center">
          <vstack gap="small" alignment="center">
            {pin.includeLink && (
              <hstack
                borderColor={light}
                border="thick"
                cornerRadius="medium"
                width={"147px"}
                height={"32px"}
                onPress={() => {
                  if (pin.url) {
                    context.ui.navigateTo(pin.url);
                  }
                }}
              >
                <hstack alignment="middle center" width={"100%"}>
                  <text
                    width={"100%"}
                    color="black white"
                    weight="bold"
                    size="small"
                    alignment="center"
                  >
                    Set My Flair
                  </text>
                </hstack>
              </hstack>
            )}
            {!pin.includeLink && (
              <hstack
                borderColor={light}
                border="thick"
                cornerRadius="medium"
                width={"147px"}
                height={"32px"}
                onPress={() => context.ui.showForm(setUserFlair)}
              >
                <hstack alignment="middle center" width={"100%"}>
                  <text
                    width={"100%"}
                    color="black white"
                    weight="bold"
                    size="small"
                    alignment="center"
                  >
                    Set My Flair Text
                  </text>
                </hstack>
              </hstack>
            )}
          </vstack>
        </hstack>
      </Page.Content>
    </Page>
  );
};
