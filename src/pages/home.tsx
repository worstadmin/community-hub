import { Devvit, useState, FormField } from "@devvit/public-api";
import { PageProps } from "../types/page.js";
import { PinButton } from "../components/Pin/Pin.js";
import { chunk, deepClone } from "../util.js";
import { Schema } from "../api/Schema.js";
import { z } from "zod";
import { dset } from "dset";
import { Page } from "../components/Page.js";
import { Pin } from "../components/Pin/common.js";

export default Devvit;
export const HomePage = async ({
  navigate,
  context,
  pinPost,
  isOwner,
  isAdminCmty,
  isModSupport,
  isModNews,
  isDevvit,
  isCoconaad,
  isInsideMollywood,
  currentUserUsername,
  pinPostMethods: { updatePinPost, updatePinPostPin },
}: PageProps) => {
  // Only living here instead of at PinButton due to bug:
  // https://reddit.atlassian.net/browse/DX-4508
  const [formPin, setFormPin] = useState<z.infer<
    (typeof Schema)["formPin"]
  > | null>(null);
  const enabledPins = pinPost.pins.filter((x) => x.enabled);

  const devvitDiscordPin: Pin = {
    type: "link",
    url: "https://discord.gg/R7yu2wh9Qz",
    id: "devvitDiscord",
    pinTitle: "Discord",
    pinIcon: "chat",
    enabled: true,
  };

  const fundsPin: Pin = {
    type: "link",
    url: "https://developers.reddit.com/docs/reddit_developer_funds",
    id: "devvitFunds",
    pinTitle: "Developer Funds",
    pinIcon: "contest",
    enabled: true,
  };
  if (isDevvit) {
    enabledPins.push(devvitDiscordPin);
    enabledPins.push(fundsPin);
  }

  const editHomePage = context.useForm(
    () => {
      return {
        fields: [
          {
            name: "header",
            label: `H1`,
            type: "string",
            defaultValue: `${pinPost.header}`,
          },
        ],
        title: "Edit Page",
        acceptLabel: "Save",
      };
    },
    async (data) => {
      await updatePinPost({
        header: String(data.header),
      });
      context.ui.showToast(`Your page has been updated!`);
    }
  );

  //contact mod form
  const contactMods = context.useForm(
    (data) => {
      return {
        fields: [
          {
            name: "subject",
            label: `Subject`,
            type: "string",
          },
          {
            name: "message",
            label: `Message`,
            type: "paragraph",
          },
          {
            name: "from",
            label: `From`,
            type: "string",
            defaultValue: `${data.userName}`,
            disabled: true,
          },
        ],
        title: "Contact the mods",
        acceptLabel: "Send",
      };
    },
    async (data) => {
      const { reddit } = context;
      if (!data.userName) {
        context.ui.showToast("You must be logged in to take this action");
        return;
      }
      const subName = await (
        await reddit.getSubredditById(context.subredditId)
      ).name;
      const subject = data.subject || "";
      const message = data.message || "";
      const from = data.userName;
      await reddit.sendPrivateMessage({
        subject: String(subject),
        text: `
  From: ${from}
  ${message}`,
        to: subName,
      });
      context.ui.showToast(`Message sent to the mods!`);
    }
  );

  const editFormMode = context.useForm(
    () => {
      if (!formPin) {
        throw new Error(`No form pin found!`);
      }
      /**
       * IMPORTANT!!
       *
       * Always make the name of the form items the same as the keys in
       * the form pin object. Arrays are dot notated with the number being
       * their index in the array.
       */
      return {
        title: `Editing: ${formPin.formTitle || "Form"}`,
        fields: [
          {
            label: "Form Setup",
            type: "group",
            fields: [
              {
                type: "string",
                label: "Form Title",
                defaultValue: formPin.formTitle,
                name: "formTitle",
              },
            ],
          },
          ...(formPin.items.map((item, index) => {
            return {
              label: `Question ${index + 1}`,
              type: "group",
              fields: [
                {
                  type: "string",
                  label: "Label",
                  name: `items.${index}.label`,
                  defaultValue: item.label,
                },
                {
                  type: "select",
                  label: "Type",
                  name: `items.${index}.type`,
                  defaultValue: [item.type],
                  options: [
                    { label: "String", value: "string" },
                    { label: "Paragraph", value: "paragraph" },
                  ],
                },
                {
                  type: "boolean",
                  label: "Required",
                  name: `items.${index}.required`,
                  defaultValue: item.required,
                },
              ],
            };
          }) as FormField[]),
        ],
      };
    },
    async (data) => {
      if (!formPin) {
        throw new Error(`No form pin found!`);
      }

      const newFormPin = deepClone(formPin);
      Object.entries(data).forEach(([key, value]) => {
        const path = key.split(".");
        // Select returns an array not an item, even with multiselect is off
        dset(
          newFormPin,
          path,
          key.endsWith(".type") ? (value as any)[0] : value
        );
      });

      // This checks against the schema in case we incorrectly set an object key
      // we do not expect
      await updatePinPostPin(newFormPin.id, newFormPin);

      context.ui.showToast(`Form fields updated successfully!`);
    }
  );

  const submitFormMode = context.useForm(
    () => {
      if (!formPin) {
        throw new Error(`No form pin found!`);
      }

      return {
        title: formPin.formTitle,
        description: formPin.formDescription,
        acceptLabel: formPin.formAcceptLabel || "Accept",
        cancelLabel: formPin.formCancelLabel || "Cancel",
        fields: formPin.items,
      };
    },
    async (data) => {
      if (!formPin) {
        throw new Error(`No form pin found!`);
      }

      if (currentUserUsername === "") {
        context.ui.showToast("You must be logged in to take this action");
        return;
      }

      const { reddit } = context;
      const currentSubreddit = await reddit.getCurrentSubreddit();
      const subName = currentSubreddit.name;

      let messageBody = `New ${formPin.formName}: u/${currentUserUsername}`;
      Object.entries(data).forEach(([key, value]) => {
        const relatedPinItem = formPin.items.find((item) => item.name === key);
        if (!relatedPinItem) {
          throw new Error(`Cannot find related form item from key: ${key}`);
        }

        messageBody += `
      
**${relatedPinItem.label}**
${value}`;
      });

      const msgOpt = {
        subject: `New ${
          formPin.formName || "Form"
        } Submission: ${currentUserUsername}`,
        to: `r/${subName}`,
        text: messageBody,
      };

      //would love to move these out of mod convos
      await reddit.sendPrivateMessage(msgOpt);
      context.ui.showToast(`Message sent!`);
    }
  );

  const ownerChoiceForm = context.useForm(
    () => {
      return {
        title: "Edit or preview",
        fields: [
          {
            name: "editMode",
            label: `Edit the form?`,
            type: "boolean",
            defaultValue: false,
          },
        ],
        acceptLabel: "Next",
      };
    },
    (data) => {
      if (data.editMode) {
        context.ui.showForm(editFormMode);
      } else {
        context.ui.showForm(submitFormMode);
      }
    }
  );

  const userForm = context.useForm(
    () => {
      return {
        title: "Note: message will be sent from your username",
        fields: [],
        acceptLabel: "Next",
      };
    },
    (data) => {
      context.ui.showForm(submitFormMode);
    }
  );

  const editPage: Devvit.Blocks.OnPressEventHandler = async () => {
    context.ui.showForm(editHomePage);
  };

  const settingsPage: Devvit.Blocks.OnPressEventHandler = async () => {
    navigate("admin");
  };
  let img = pinPost.featuredImage;
  if (!img) {
    img = "devvit-logo.png";
  }

  return (
    <Page>
      <Page.Content navigate={navigate} showHomeButton={false}>
        <vstack
          alignment="center"
          lightBackgroundColor="#FFFFFF"
          darkBackgroundColor="#1A1A1B"
        >
          <zstack width={100} alignment="middle">
            <hstack width={100} alignment="center">
              <vstack>
                <spacer size="medium" />
                <text size="xxlarge" color="black white" weight="bold">
                  {pinPost.header}
                </text>
              </vstack>
            </hstack>
            {isOwner && (
              <hstack gap="small" alignment="start">
                <hstack>
                  <button
                    onPress={settingsPage}
                    icon="settings"
                    size="small"
                    textColor="green"
                    appearance="primary"
                  ></button>
                </hstack>
                <hstack>
                  <button
                    onPress={editPage}
                    icon="edit"
                    size="small"
                    textColor="green"
                    appearance="primary"
                  ></button>
                </hstack>
              </hstack>
            )}
          </zstack>
          <hstack alignment="middle center">
            {isAdminCmty && (
              <vstack>
                <spacer size="small" />
                <image
                  url={"loading.gif"}
                  imageWidth={60}
                  imageHeight={60}
                  resizeMode="fit"
                />
                <spacer size="small" />
              </vstack>
            )}
            {isModSupport && (
              <vstack>
                <spacer size="small" />
                <image
                  url={"mod-snoo.png"}
                  imageWidth={70}
                  imageHeight={70}
                  resizeMode="fit"
                />
                <spacer size="medium" />
              </vstack>
            )}
            {isCoconaad && (
              <vstack>
                <spacer size="small" />
                <image
                  url={"coconaad.png"}
                  imageWidth={70}
                  imageHeight={70}
                  resizeMode="fit"
                />
                <spacer size="medium" />
              </vstack>
            )}
            {isInsideMollywood && (
              <vstack>
                <spacer size="small" />
                <image
                  url={"mollywood.png"}
                  imageWidth={70}
                  imageHeight={70}
                  resizeMode="fit"
                />
                <spacer size="medium" />
              </vstack>
            )}
            {isModNews && (
              <vstack>
                <spacer size="small" />
                <image
                  url={"modnews.png"}
                  imageWidth={70}
                  imageHeight={70}
                  resizeMode="fit"
                />
                <spacer size="medium" />
              </vstack>
            )}
          </hstack>
          {!isAdminCmty &&
            !isModSupport &&
            !isModNews &&
            !isCoconaad &&
            !isInsideMollywood && <spacer size="large" />}
          <hstack alignment="center" gap="small" maxWidth={100} width={100}>
            {chunk(enabledPins, enabledPins.length / 2)
              .reverse()
              .map((pins) => {
                return (
                  <vstack gap="small">
                    {pins.map((pin) => {
                      return (
                        <PinButton
                          pin={pin}
                          navigate={navigate}
                          context={context}
                          pinPost={pinPost}
                          currentUserUsername={currentUserUsername}
                          onClickForm={(pin) => {
                            console.log(pin);
                            setFormPin(pin);
                            if (isOwner) {
                              context.ui.showForm(ownerChoiceForm);
                            } else {
                              context.ui.showForm(userForm);
                            }
                          }}
                        />
                      );
                    })}
                  </vstack>
                );
              })}
          </hstack>
        </vstack>
      </Page.Content>
    </Page>
  );
};
