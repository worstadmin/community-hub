import { Devvit } from "@devvit/public-api";

import { Schema } from "../../api/Schema.js";
import { CommonPinProps } from "./common.js";
import { z } from "zod";
import { formatUrl, randomId } from "../../util.js";
import { Page } from "../Page.js";
import { PinPost } from "../../api/PinPost.js";
import { maxHomepageLabelLength } from "../../constants.js";

type WikiPin = z.infer<(typeof Schema)["wikiPin"]>;

export const WikiPin = ({
  pin,
  context,
  updatePinPostPin,
  isOwner,
  navigate,
  pinPost: {
    primaryColor: { light },
  },
}: CommonPinProps & { pin: WikiPin }) => {
  const editWikiForm = context.useForm(
    () => {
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
        ],
        title: "Edit Events Page",
        acceptLabel: "Save",
      };
    },
    async (data: any) => {
      if (data.pinTitle.length > maxHomepageLabelLength) {
        context.ui.showToast(`Too many characters for Homepage Button Text`);
        return;
      }
      updatePinPostPin(pin.id, data);
      context.ui.showToast(`Your page has been updated!`);
    }
  );

  const wikiItemForm = context.useForm(
    () => {
      return {
        fields: [
          { name: "title", label: `Title`, type: "string" },
          { name: "description", label: `Description`, type: "string" },
          { name: "url", label: `Url`, type: "string" },
          { name: "pinIcon", label: `Icon`, type: "string" },
        ],
        title: "Add Item",
        acceptLabel: "Add",
      };
    },
    async (data) => {
      if (pin.items.length > 9) {
        context.ui.showToast(`Sorry, you can only have 10 items at one time.`);
        return;
      }

      await updatePinPostPin(pin.id, {
        type: "wiki",
        items: [
          ...pin.items,
          {
            id: randomId(),
            description: String(data.description) || "",
            title: String(data.title) || "",
            url: String(data.url) || null,
          },
        ],
      });

      context.ui.showToast(`Item added!`);
    }
  );

  const editWikiItemForm = context.useForm(
    (dataArgs) => {
      const data = dataArgs as WikiPin["items"][number];

      return {
        fields: [
          {
            name: "title",
            label: `Title`,
            type: "string",
            defaultValue: data.title,
          },
          // {
          //   name: "description",
          //   label: `Description`,
          //   type: "string",
          //   defaultValue: data.description,
          // },
          {
            name: "url",
            label: `Url`,
            type: "string",
            defaultValue: data.url || "",
          },
          {
            name: "id",
            label: `ID`,
            type: "string",
            defaultValue: `${data.id}`,
            disabled: true,
          },
        ],
        title: "Edit Item",
        acceptLabel: "Save",
      };
    },
    async (data) => {
      await updatePinPostPin(pin.id, {
        type: "wiki",
        items: pin.items.map((x) => {
          if (x.id === data.id) {
            return {
              ...x,
              ...data,
              url: data.url ? formatUrl(String(data.url)) : x.url,
            };
          }

          return x;
        }),
      });

      context.ui.showToast(`Your item has been updated!`);
    }
  );

  const removeItem = async (itemId: string) => {
    await updatePinPostPin(pin.id, {
      type: "wiki",
      items: pin.items.filter((item) => item.id !== itemId),
    });

    context.ui.showToast("Item successfully removed!");
  };

  const addWikiItem: Devvit.Blocks.OnPressEventHandler = async () => {
    context.ui.showForm(wikiItemForm);
  };

  const editPage: Devvit.Blocks.OnPressEventHandler = async () => {
    context.ui.showForm(editWikiForm);
  };

  const settingsPage: Devvit.Blocks.OnPressEventHandler = async () => {
    navigate("admin");
  };

  const itemArr = [];

  for (const item of pin.items) {
    itemArr.push(
      <>
        <zstack>
          <hstack
            onPress={() => {
              if (item.url) {
                context.ui.navigateTo(item.url);
              }
            }}
            borderColor={light}
            border="thick"
            cornerRadius="medium"
            width={"147px"}
            height={"32px"}
          >
            <hstack alignment="middle center" width={"100%"}>
              <text
                width={"100%"}
                color="black white"
                weight="bold"
                size="small"
                alignment="center"
              >
                {item.title}
              </text>
            </hstack>
          </hstack>
          {isOwner && (
            <hstack height={"100%"} gap="none">
              <hstack height={"100%"} alignment="start">
                <hstack
                  alignment="middle center"
                  width={"30px"}
                  onPress={() => context.ui.showForm(editWikiItemForm, item)}
                >
                  <icon name="edit-fill" color="red" size="xsmall" />
                </hstack>
              </hstack>
              <hstack height={"100%"} alignment="end">
                <hstack
                  alignment="middle center"
                  width={"30px"}
                  onPress={() => removeItem(item.id)}
                >
                  <icon name="delete-fill" color="red" size="xsmall" />
                </hstack>
              </hstack>
            </hstack>
          )}
        </zstack>
      </>
    );
  }

  if (itemArr.length % 2 === 1) {
    itemArr.splice(
      1,
      0,
      <>
        <hstack cornerRadius="medium" width={"147px"} height={"32px"}></hstack>
      </>
    );
  }
  let row1 = itemArr.slice(6, 8);
  let row2 = itemArr.slice(4, 6);
  let row3 = itemArr.slice(2, 4);
  let row4 = itemArr.slice(0, 2);

  return (
    <Page>
      {isOwner && (
        <Page.Nav
          buttonStart={{
            buttonStartProps: { onPress: settingsPage, icon: "settings" },
            buttonStartText: "Settings",
          }}
          buttonMiddle={{
            buttonMiddleProps: { onPress: addWikiItem, icon: "add" },
            buttonMiddleText: `Add Item`,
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
        <Page.ContentSubHeader>{pin.subheader}</Page.ContentSubHeader>
        <spacer size="medium" />
        <vstack alignment="center" width={"100%"} gap="small">
          <hstack gap="small">{row1}</hstack>
          <hstack gap="small">{row2}</hstack>
          <hstack gap="small">{row3}</hstack>
          <hstack gap="small">{row4}</hstack>
        </vstack>
      </Page.Content>
    </Page>
  );
};
