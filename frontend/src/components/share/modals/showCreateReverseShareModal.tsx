import {
  Textarea,
  Button,
  Grid,
  Group,
  NumberInput,
  Select,
  Stack,
  Switch,
  Text,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { yupResolver } from "mantine-form-yup-resolver";
import { useModals } from "@mantine/modals";
type ModalsContextProps = ReturnType<
  typeof import("@mantine/modals").useModals
>;
import { getCookie, setCookie } from "cookies-next";
import moment from "moment";
import { FormattedMessage } from "react-intl";
import * as yup from "yup";
import useTranslate, {
  translateOutsideContext,
} from "../../../hooks/useTranslate.hook";
import shareService from "../../../services/share.service";
import { Timespan } from "../../../types/timespan.type";
import { getExpirationPreview } from "../../../utils/date.util";
import { byteToHumanSizeString } from "../../../utils/fileSize.util";
import { generateShareId } from "../../../utils/share.util";
import toast from "../../../utils/toast.util";
import FileSizeInput from "../../core/FileSizeInput";
import CustomUrlInput from "../CustomUrlInput";
import showCompletedReverseShareModal from "./showCompletedReverseShareModal";

const showCreateReverseShareModal = (
  modals: ModalsContextProps,
  showSendEmailNotificationOption: boolean,
  maxExpiration: Timespan,
  defaultExpiration: Timespan,
  reverseShareSimpleOnly: boolean,
  appUrl: string,
  defaultAppUrl: string,
  maxShareSize: number,
  getReverseShares: () => void,
  shareIdLength: number = 16,
) => {
  const t = translateOutsideContext();

  return modals.openModal({
    title: t("account.reverseShares.modal.title"),
    children: (
      <Body
        showSendEmailNotificationOption={showSendEmailNotificationOption}
        getReverseShares={getReverseShares}
        maxExpiration={maxExpiration}
        defaultExpiration={defaultExpiration}
        reverseShareSimpleOnly={reverseShareSimpleOnly}
        appUrl={appUrl}
        defaultAppUrl={defaultAppUrl}
        maxShareSize={maxShareSize}
        shareIdLength={shareIdLength}
      />
    ),
  });
};

const Body = ({
  getReverseShares,
  showSendEmailNotificationOption,
  maxExpiration,
  defaultExpiration,
  reverseShareSimpleOnly,
  appUrl,
  defaultAppUrl,
  maxShareSize,
  shareIdLength = 16,
}: {
  getReverseShares: () => void;
  showSendEmailNotificationOption: boolean;
  maxExpiration: Timespan;
  defaultExpiration: Timespan;
  reverseShareSimpleOnly: boolean;
  appUrl: string;
  defaultAppUrl: string;
  maxShareSize: number;
  shareIdLength?: number;
}) => {
  const modals = useModals();
  const t = useTranslate();

  const userMaxShareSize = maxShareSize;
  const generatedToken = generateShareId(shareIdLength);

  const defaultTimespan = defaultExpiration
    ? defaultExpiration
    : { value: 7, unit: "days" };

  const form = useForm({
    initialValues: {
      token: generatedToken,
      description: "",
      easyUpload: false,
      maxShareSize: userMaxShareSize,
      maxUseCount: 1,
      sendEmailNotification: false,
      expiration_num: defaultTimespan.value,
      expiration_unit: `-${defaultTimespan.unit}` as string,
      // the cookies hold the text "true" or "false"
      simplified: reverseShareSimpleOnly
        ? true
        : getCookie("reverse-share.simplified") === "true",
      publicAccess: getCookie("reverse-share.public-access") !== "false",
    },
    validate: yupResolver(
      yup.object().shape({
        token: yup
          .string()
          .required(t("common.error.field-required"))
          .min(3, t("common.error.too-short", { length: 3 }))
          .max(50, t("common.error.too-long", { length: 50 }))
          .matches(new RegExp("^[a-zA-Z0-9_-]*$"), {
            message: t("upload.modal.link.error.invalid"),
          }),
        maxUseCount: yup
          .number()
          .typeError(t("common.error.invalid-number"))
          .min(1, t("common.error.number-too-small", { min: 1 }))
          .max(1000, t("common.error.number-too-large", { max: 1000 }))
          .required(t("common.error.field-required")),
        maxShareSize: yup
          .number()
          .typeError(t("common.error.invalid-number"))
          .max(
            userMaxShareSize,
            t("upload.dropzone.notify.file-too-big", {
              maxSize: byteToHumanSizeString(userMaxShareSize),
            }),
          )
          .required(t("common.error.field-required")),
      }),
    ),
  });

  const onSubmit = form.onSubmit(async (values) => {
    if (!(await shareService.isReverseShareTokenAvailable(values.token))) {
      form.setFieldError("token", t("upload.modal.link.error.taken"));
      return;
    }

    // remember simplified and publicAccess in cookies
    setCookie("reverse-share.simplified", values.simplified);
    setCookie("reverse-share.public-access", values.publicAccess);

    const expirationDate = moment().add(
      form.values.expiration_num,
      form.values.expiration_unit.replace(
        "-",
        "",
      ) as moment.unitOfTime.DurationConstructor,
    );
    if (
      maxExpiration.value != 0 &&
      expirationDate.isAfter(
        moment().add(maxExpiration.value, maxExpiration.unit),
      )
    ) {
      form.setFieldError(
        "expiration_num",
        t("upload.modal.expires.error.too-long", {
          max: moment
            .duration(maxExpiration.value, maxExpiration.unit)
            .humanize(),
        }),
      );
      return;
    }

    shareService
      .createReverseShare(
        values.expiration_num + values.expiration_unit,
        values.maxShareSize,
        values.maxUseCount,
        values.sendEmailNotification,
        values.simplified,
        values.publicAccess,
        values.token,
        values.description.trim() || undefined,
        values.simplified && values.easyUpload,
      )
      .then(({ token }) => {
        modals.closeAll();
        const link = `${appUrl !== defaultAppUrl ? appUrl : window.location.origin}/upload/${token}`;
        showCompletedReverseShareModal(modals, link, getReverseShares);
      })
      .catch(toast.axiosError);
  });

  return (
    <Group>
      <form onSubmit={onSubmit}>
        <Stack align="stretch">
          <Textarea
            label={t("reverse.private")}
            maxLength={512}
            {...form.getInputProps("description")}
          />
          <CustomUrlInput
            form={form}
            fieldName="token"
            shareIdLength={shareIdLength}
            appUrl={appUrl}
            defaultAppUrl={defaultAppUrl}
            pathPrefix="/upload/"
          />
          <div>
            <Grid align={form.errors.expiration_num ? "center" : "flex-end"}>
              <Grid.Col span={{ base: 12, xs: 6 }}>
                <NumberInput
                  min={1}
                  max={99999}
                  decimalScale={0}
                  variant="filled"
                  label={t("account.reverseShares.modal.expiration.label")}
                  {...form.getInputProps("expiration_num")}
                />
              </Grid.Col>
              <Grid.Col span={{ base: 12, xs: 6 }}>
                <Select
                  {...form.getInputProps("expiration_unit")}
                  data={[
                    // Set the label to singular if the number is 1, else plural
                    {
                      value: "-minutes",
                      label:
                        form.values.expiration_num == 1
                          ? t("upload.modal.expires.minute-singular")
                          : t("upload.modal.expires.minute-plural"),
                    },
                    {
                      value: "-hours",
                      label:
                        form.values.expiration_num == 1
                          ? t("upload.modal.expires.hour-singular")
                          : t("upload.modal.expires.hour-plural"),
                    },
                    {
                      value: "-days",
                      label:
                        form.values.expiration_num == 1
                          ? t("upload.modal.expires.day-singular")
                          : t("upload.modal.expires.day-plural"),
                    },
                    {
                      value: "-weeks",
                      label:
                        form.values.expiration_num == 1
                          ? t("upload.modal.expires.week-singular")
                          : t("upload.modal.expires.week-plural"),
                    },
                    {
                      value: "-months",
                      label:
                        form.values.expiration_num == 1
                          ? t("upload.modal.expires.month-singular")
                          : t("upload.modal.expires.month-plural"),
                    },
                    {
                      value: "-years",
                      label:
                        form.values.expiration_num == 1
                          ? t("upload.modal.expires.year-singular")
                          : t("upload.modal.expires.year-plural"),
                    },
                  ]}
                />
              </Grid.Col>
            </Grid>
            <Text
              mt="sm"
              fs="italic"
              size="xs"
              sx={(theme) => ({
                color: theme.colors.gray[6],
              })}
            >
              {getExpirationPreview(
                {
                  expiresOn: t("account.reverseShare.expires-on"),
                  neverExpires: t("account.reverseShare.never-expires"),
                },
                form,
              )}
            </Text>
          </div>
          <FileSizeInput
            label={t("account.reverseShares.modal.max-size.label")}
            {...form.getInputProps("maxShareSize")}
            value={form.values.maxShareSize}
          />
          <NumberInput
            min={1}
            max={1000}
            decimalScale={0}
            variant="filled"
            label={t("account.reverseShares.modal.max-use.label")}
            description={t("account.reverseShares.modal.max-use.description")}
            {...form.getInputProps("maxUseCount")}
          />
          {showSendEmailNotificationOption && (
            <Switch
              mt="xs"
              labelPosition="left"
              label={t("account.reverseShares.modal.send-email")}
              description={t(
                "account.reverseShares.modal.send-email.description",
              )}
              {...form.getInputProps("sendEmailNotification", {
                type: "checkbox",
              })}
            />
          )}
          {form.values.simplified && (
            <Switch
              label={t("reverse.easy")}
              {...form.getInputProps("easyUpload", { type: "checkbox" })}
            />
          )}
          {!reverseShareSimpleOnly && (
            <Switch
              mt="xs"
              labelPosition="left"
              label={t("account.reverseShares.modal.simplified")}
              description={t(
                "account.reverseShares.modal.simplified.description",
              )}
              {...form.getInputProps("simplified", {
                type: "checkbox",
              })}
            />
          )}
          <Switch
            mt="xs"
            labelPosition="left"
            label={t("account.reverseShares.modal.public-access")}
            description={t(
              "account.reverseShares.modal.public-access.description",
            )}
            {...form.getInputProps("publicAccess", {
              type: "checkbox",
            })}
          />
          <Button mt="md" type="submit">
            <FormattedMessage id="common.button.create" />
          </Button>
        </Stack>
      </form>
    </Group>
  );
};

export default showCreateReverseShareModal;
