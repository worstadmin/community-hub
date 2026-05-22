import { Devvit, FormKey } from "@devvit/public-api";
import { z } from "zod";
import { Schema } from "../../api/Schema.js";
import { PageProps } from "../../types/page.js";
import { CommonPinProps, Pin as PinType } from "./common.js";
import { EventsPin } from "./EventsPin.js";
import { WikiPin } from "./WikiPin.js";
import { FlairPin } from "./FlairPin.js";

type PinButtonProps = {
  pin: PinType;
  navigate: PageProps["navigate"];
  context: Devvit.Context;
  currentUserUsername: string;
  pinPost: PageProps["pinPost"];
  /** Needed to workaround this bug/limitation: https://reddit.slack.com/archives/C04J8LTDYT1/p1701708939696049 */
  onClickForm: (pin: z.infer<(typeof Schema)["formPin"]>) => void;
};

export const PinButton = ({
  pin,
  navigate,
  context,
  currentUserUsername,
  onClickForm,
  pinPost,
}: PinButtonProps) => {
  return (
    <hstack
      onPress={() => {
        if (pin.type === "link" && pin.url) {
          context.ui.navigateTo(pin.url);
          return;
        }

        if (pin.type === "form") {
          onClickForm(pin);
          return;
        }

        navigate("pin_detail", { pinId: pin.id });
      }}
      borderColor={pinPost.primaryColor.light}
      border="thick"
      cornerRadius="medium"
      width={"147px"}
      height={"32px"}
    >
      <hstack alignment="middle center" width={"100%"}>
        <icon name={pin.pinIcon} size="small" color="black white" />
        <spacer size="small" />
        <text color="black white" weight="bold" size="small">
          {pin.pinTitle}
        </text>
      </hstack>
    </hstack>
  );
};

const PagePin = ({
  pin,
}: CommonPinProps & { pin: z.infer<(typeof Schema)["pagePin"]> }) => {
  return <hstack>pin detail</hstack>;
};

const FormPin = ({
  pin,
}: CommonPinProps & { pin: z.infer<(typeof Schema)["formPin"]> }) => {
  return <hstack>pin detail</hstack>;
};

export const Pin = ({
  pin,
  ...rest
}: CommonPinProps & {
  pin: PinType;
}) => {
  const { type } = pin;

  switch (type) {
    case "events":
      return <EventsPin pin={pin} {...rest} />;
    case "flair":
      return <FlairPin pin={pin} {...rest} />;
    case "form":
      return <FormPin pin={pin} {...rest} />;
    case "link":
      throw new Error(`Not implemented!`);
    case "page":
      return <PagePin pin={pin} {...rest} />;
    case "wiki":
      return <WikiPin pin={pin} {...rest} />;

    default:
      throw new Error(`Unhandled route: ${type satisfies never}`);
  }
};
