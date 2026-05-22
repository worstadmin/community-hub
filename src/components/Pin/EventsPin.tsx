import { Context, Devvit, IconName } from "@devvit/public-api";

import { Schema } from "../../api/Schema.js";
import { CommonPinProps } from "./common.js";
import { z } from "zod";
import { formatUrl, randomId } from "../../util.js";
import { Page } from "../Page.js";
import { PinPost } from "../../api/PinPost.js";
import { maxHomepageLabelLength } from "../../constants.js";

type EventsPin = z.infer<(typeof Schema)["eventsPin"]>;

export const EventsPin = ({
  pin,
  context,
  updatePinPostPin,
  isOwner,
  isRMCAdmin,
  currentUserUsername,
  navigate,
  pinPost: {
    primaryColor: { light },
  },
}: CommonPinProps & { pin: EventsPin }) => {
  const editEventsPage = context.useForm(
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
      context.ui.showToast(`Your page has been updated! Refresh.`);
    }
  );

  const eventForm = context.useForm(
    () => {
      return {
        fields: [
          { name: "title", label: `Event Title`, type: "string" },
          { name: "startDate", label: `Date`, type: "string" },
          {
            name: "startTime",
            label: `Time`,
            type: "string",
            placeholder: "xx:xx pm/am ET",
          },
          {
            name: "url",
            label: `Link`,
            type: "string",
            placeholder: "Link your event",
          },
        ],
        title: "Add Event",
        acceptLabel: "Add",
      };
    },
    async (data) => {
      if (pin.events.length > 9) {
        context.ui.showToast(
          `Sorry, you can only have 10 event listings at one time.`
        );
        return;
      }

      await updatePinPostPin(pin.id, {
        type: "events",
        events: [
          ...pin.events,
          {
            id: randomId(),
            enableReminders: true,
            description: "",
            url: String(data.url),
            startDate: String(data.startDate),
            startTime: String(data.startTime),
            title: String(data.title),
            subscribers: [],
          },
        ],
      });
      context.ui.showToast(`Event added!`);
    }
  );

  const editEventForm = context.useForm(
    (dataArgs) => {
      const data = dataArgs as EventsPin["events"][number];

      return {
        fields: [
          {
            name: "title",
            label: `Event Title`,
            type: "string",
            defaultValue: `${data.title}`,
          },
          {
            name: "startDate",
            label: `Date`,
            type: "string",
            defaultValue: `${data.startDate}`,
          },
          {
            name: "startTime",
            label: `Time`,
            type: "string",
            defaultValue: `${data.startTime}`,
          },
          {
            name: "url",
            label: `URL`,
            type: "string",
            defaultValue: `${data.url}`,
          },
          {
            name: "id",
            label: `Event ID`,
            type: "string",
            defaultValue: `${data.id}`,
            disabled: true,
          },
        ],
        title: "Edit Event",
        acceptLabel: "Save Event",
      };
    },
    async (data) => {
      await updatePinPostPin(pin.id, {
        type: "events",
        events: pin.events.map((x) => {
          if (x.id === data.id) {
            return {
              ...x,
              ...data,
              // url: data.url,
            };
          }

          return x;
        }),
      });

      context.ui.showToast(`Your event has been updated!`);
    }
  );

  const removeEvent = async (eventId: string) => {
    await updatePinPostPin(pin.id, {
      type: "events",
      events: pin.events.filter((event) => event.id !== eventId),
    });

    context.ui.showToast("Event successfully removed!");
  };

  const eventSubscribe = async (eventId: string, subscribers: string[]) => {
    if (currentUserUsername === "") {
      context.ui.showToast("You must be logged in to take this action");
      return;
    }
    let wasSubsribed = false;
    for (const sub of subscribers) {
      if (sub.toLowerCase() === currentUserUsername.toLowerCase()) {
        context.ui.showToast(
          "You have successfully unsubscribed from this event."
        );
        const index = subscribers.indexOf(sub);
        if (index > -1) {
          // only splice array when item is found
          subscribers.splice(index, 1); // 2nd parameter means remove one item only
        }

        wasSubsribed = true;
      }
      await updatePinPostPin(pin.id, {
        type: "events",
        events: pin.events.map((x) => {
          if (x.id === eventId) {
            return {
              ...x,
              subscribers: subscribers,
            };
          }

          return x;
        }),
      });
      return;
    }
    if (!wasSubsribed) {
      subscribers.push(currentUserUsername);
      context.ui.showToast(
        "You have successfully subscribed to notifications about this event."
      );

      await updatePinPostPin(pin.id, {
        type: "events",
        events: pin.events.map((x) => {
          if (x.id === eventId) {
            return {
              ...x,
              subscribers: subscribers,
            };
          }

          return x;
        }),
      });
      return;
    }
  };

  const sendNotificationForm = context.useForm(
    (dataArgs) => {
      const data = dataArgs as EventsPin["events"][number];
      return {
        fields: [
          {
            name: "subject",
            label: `Subject Line`,
            type: "string",
            defaultValue: `${data.title} starting soon`,
          },
          {
            name: "body",
            label: `Body Text`,
            type: "paragraph",
            defaultValue: `${data.title} is starting at ${
              data.startTime
            }! Don't forget to join us. ${data.url ? data.url : ""}`,
          },
          {
            name: "id",
            label: `Event ID`,
            type: "string",
            disabled: true,
            defaultValue: `${data.id}`,
          },
        ],
        title: "Send Event Notification",
        acceptLabel: "Send",
      };
    },
    async (data) => {
      const { reddit } = context;
      let subscribes: string[] = [];
      const cE = pin.events.map((event) => {
        if (event.id === data.id) {
          subscribes = event.subscribers;
        }
      });
      //TODO: add confirmation screen "Are you sure you want to send x messages about this event?"
      if (!subscribes) {
        context.ui.showToast("Sorry, no one has subscribed to this event.");
        return;
      }
      if (subscribes.length < 2) {
        await reddit.sendPrivateMessage({
          to: subscribes[0],
          subject: String(data.subject),
          text: String(data.body),
        });
      } else {
        for (const subscriber of subscribes) {
          await reddit.sendPrivateMessage({
            to: subscriber,
            subject: String(data.subject),
            text: String(data.body),
          });
        }
      }
      context.ui.showToast("Notifications successfully sent.");
    }
  );

  const addEventListing: Devvit.Blocks.OnPressEventHandler = async () => {
    context.ui.showForm(eventForm);
  };

  const editPage: Devvit.Blocks.OnPressEventHandler = async () => {
    context.ui.showForm(editEventsPage);
  };

  const settingsPage: Devvit.Blocks.OnPressEventHandler = async () => {
    navigate("admin");
  };

  async function sendRMCSignUps(title: string, subscribers: string[]) {
    const { reddit } = context;
    const admin = await (await reddit.getCurrentUser())!.username;
    const text = `${subscribers.map((i) => {
      `* ${i}  
`;
    })}`;
    await reddit.sendPrivateMessage({
      to: admin,
      subject: `${title} Attendees`,
      text: text,
    });
  }

  function isSubscribed(subscribers: string[]) {
    let notifcationIcon: IconName = "notification";
    for (const s of subscribers) {
      console.log(s);
      if (currentUserUsername.toLowerCase() === s.toLowerCase()) {
        notifcationIcon = "notification-fill";
      }
    }
    return notifcationIcon;
  }

  const eventArr = [];

  for (const event of pin.events) {
    eventArr.push(
      <>
        <zstack>
          <hstack
            borderColor={light}
            border="thick"
            cornerRadius="small"
            width={"130px"}
            height={"67px"}
          >
            <hstack alignment="center" width={"100%"}>
              <vstack width={"100%"}>
                <vstack height={"3px"} />
                <hstack>
                  <hstack width={"5px"} />
                  <text
                    color="black white"
                    weight="bold"
                    size="xsmall"
                    alignment="start"
                  >
                    {event.startDate} @ {event.startTime}
                  </text>
                  <spacer grow />
                  <icon
                    name={isSubscribed(event.subscribers)}
                    size="xsmall"
                    color="black white"
                    onPress={() => eventSubscribe(event.id, event.subscribers)}
                  />
                  <hstack width={"3px"} />
                </hstack>
                <vstack height={"2px"} />
                <vstack backgroundColor={light} width="100%" height={"1px"} />
                <vstack height={"2px"} />
                <hstack
                  onPress={() => {
                    if (event.url) {
                      context.ui.navigateTo(event.url);
                    }
                  }}
                >
                  <hstack width={"5px"} />
                  <text
                    width={"97%"}
                    color="black white"
                    size="xsmall"
                    alignment="start"
                    wrap
                  >
                    {event.title}
                  </text>
                </hstack>
              </vstack>
            </hstack>
          </hstack>
          {isOwner && (
            <>
              <hstack height={"95%"} gap="small" alignment="start bottom">
                <spacer size="small" />
                <icon
                  name="edit-fill"
                  color="red"
                  size="xsmall"
                  onPress={() => context.ui.showForm(editEventForm, event)}
                />
                <icon
                  name="delete-fill"
                  color="red"
                  size="xsmall"
                  onPress={() => removeEvent(event.id)}
                />
                <icon
                  name="send-fill"
                  color="red"
                  size="xsmall"
                  onPress={() =>
                    context.ui.showForm(sendNotificationForm, event)
                  }
                />
                {isRMCAdmin && (
                  <icon
                    name="download-fill"
                    color="red"
                    size="xsmall"
                    onPress={() =>
                      sendRMCSignUps(event.title, event.subscribers)
                    }
                  />
                )}
              </hstack>
            </>
          )}
        </zstack>
      </>
    );
  }

  if (eventArr.length % 2 === 1) {
    eventArr.unshift(
      <>
        <hstack cornerRadius="medium" width={"130px"} height={"67px"}></hstack>
      </>
    );
  }
  let row1 = eventArr.slice(4, 6).reverse();
  let row2 = eventArr.slice(2, 4).reverse();
  let row3 = eventArr.slice(0, 2).reverse();

  return (
    <Page>
      <Page.Content navigate={navigate}>
        <spacer size="small" />
        <zstack width={100} alignment="middle">
          <hstack width={100} alignment="center">
            <vstack>
              <Page.ContentHeader>{pin.header}</Page.ContentHeader>
              {/* <Page.ContentSubHeader>{pin.subheader}</Page.ContentSubHeader> */}
            </vstack>
          </hstack>
          {isOwner && (
            <hstack gap="small" width={"100%"} alignment="top start">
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
              <hstack>
                <button
                  onPress={addEventListing}
                  icon="add"
                  size="small"
                  textColor="green"
                  appearance="primary"
                ></button>
              </hstack>
            </hstack>
          )}
        </zstack>
        <spacer grow />
        <vstack alignment="center" gap="small">
          <hstack gap="small">{row1}</hstack>
          <hstack gap="small">{row2}</hstack>
          <hstack gap="small">{row3}</hstack>
        </vstack>
      </Page.Content>
    </Page>
  );
};
