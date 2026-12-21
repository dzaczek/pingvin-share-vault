import SharePassword from "../core/SharePassword";
import {
  ActionIcon,
  Anchor,
  Badge,
  Box,
  Button,
  Checkbox,
  Collapse,
  Divider,
  Flex,
  Group,
  NumberInput,
  Progress,
  Stack,
  Text,
  Textarea,
  TextInput,
} from "@mantine/core";
import { TbInfoCircle, TbVirusSearch } from "react-icons/tb";
import { useForm } from "@mantine/form";
import { yupResolver } from "mantine-form-yup-resolver";
type ModalsContextProps = ReturnType<
  typeof import("@mantine/modals").useModals
>;
import moment from "moment";
import { FormattedMessage } from "react-intl";
import * as yup from "yup";
import { translateOutsideContext } from "../../hooks/useTranslate.hook";
import shareService from "../../services/share.service";
import { MyShare, ShareAccessLog, UpdateShare } from "../../types/share.type";
import { Timespan } from "../../types/timespan.type";
import { byteToHumanSizeString } from "../../utils/fileSize.util";
import toast from "../../utils/toast.util";
import { HoverTip } from "../core/HoverTip";
import CopyTextField from "../upload/CopyTextField";
import QRCode from "./QRCode";
import { useEffect, useState } from "react";

const showShareInformationsModal = (
  modals: ModalsContextProps,
  share: MyShare,
  maxShareSize: number,
  appUrl: string,
  defaultAppUrl: string,
  maxExpiration?: Timespan,
  onShareUpdated?: (share: MyShare) => void,
  initiallyEditing = false,
  isAdmin = false,
) => {
  const t = translateOutsideContext();

  return modals.openModal({
    title: t("account.shares.modal.share-informations"),
    // A row of the access log carries an event badge, an address with two
    // lookup icons, a repeat count and a timestamp, all on one line. At the
    // default width the timestamp and the count ran into each other.
    size: "lg",
    children: (
      <Body
        share={share}
        maxShareSize={maxShareSize}
        appUrl={appUrl}
        defaultAppUrl={defaultAppUrl}
        maxExpiration={maxExpiration}
        onShareUpdated={onShareUpdated}
        initiallyEditing={initiallyEditing}
        isAdmin={isAdmin}
      />
    ),
  });
};

const Body = ({
  share,
  maxShareSize,
  appUrl,
  defaultAppUrl,
  maxExpiration,
  onShareUpdated,
  initiallyEditing,
  isAdmin,
}: {
  share: MyShare;
  maxShareSize: number;
  appUrl: string;
  defaultAppUrl: string;
  maxExpiration?: Timespan;
  onShareUpdated?: (share: MyShare) => void;
  initiallyEditing: boolean;
  isAdmin: boolean;
}) => {
  const t = translateOutsideContext();
  const [currentShare, setCurrentShare] = useState(share);
  const [showQR, setShowQR] = useState(false);
  const [isEditing, setIsEditing] = useState(initiallyEditing);
  const [accessLog, setAccessLog] = useState<ShareAccessLog>({
    totalEvents: 0,
    entries: [],
  });

  const handleToggleQR = () => {
    setShowQR(!showQR);
  };

  useEffect(() => {
    if (!isAdmin) return;
    shareService
      .getAccessLogs(currentShare.id)
      .then(setAccessLog)
      .catch(() => setAccessLog({ totalEvents: 0, entries: [] }));
  }, [isAdmin, currentShare.id]);

  const link = `${appUrl !== defaultAppUrl ? appUrl : window.location.origin}/s/${currentShare.id}`;

  const resolvedMaxShareSize = currentShare.creator?.shareSizeLimit
    ? parseInt(currentShare.creator.shareSizeLimit)
    : maxShareSize;

  const shareSizeRatio =
    resolvedMaxShareSize > 0 ? currentShare.size / resolvedMaxShareSize : 0;

  const formattedShareSize = byteToHumanSizeString(currentShare.size);
  const formattedMaxShareSize = byteToHumanSizeString(resolvedMaxShareSize);
  const shareSizeProgress = shareSizeRatio * 100;

  const formattedCreatedAt = moment(currentShare.createdAt).format("LLL");
  const formattedExpiration =
    moment(currentShare.expiration).unix() === 0
      ? "Never"
      : moment(currentShare.expiration).format("LLL");

  if (isEditing) {
    return (
      <EditShareBody
        share={currentShare}
        maxExpiration={maxExpiration}
        onCancel={() => setIsEditing(false)}
        onShareUpdated={(updatedShare) => {
          setCurrentShare(updatedShare);
          onShareUpdated?.(updatedShare);
          setIsEditing(false);
        }}
      />
    );
  }

  return (
    <Stack align="stretch" gap="md">
      <Text size="sm">
        <b>
          <FormattedMessage id="account.shares.table.id" />:{" "}
        </b>
        {currentShare.id}
      </Text>
      <Text size="sm">
        <b>
          <FormattedMessage id="account.shares.table.name" />:{" "}
        </b>
        {currentShare.name || "-"}
      </Text>

      <Text size="sm">
        <b>
          <FormattedMessage id="account.shares.table.description" />:{" "}
        </b>
        {currentShare.description || "-"}
      </Text>

      {currentShare.recipients && currentShare.recipients.length > 0 && (
        <Text size="sm">
          <b>
            <FormattedMessage id="upload.modal.accordion.email.title" />:{" "}
          </b>
          {currentShare.recipients.join(", ")}
        </Text>
      )}

      <Text size="sm">
        <b>
          <FormattedMessage id="account.shares.table.createdAt" />:{" "}
        </b>
        {formattedCreatedAt}
      </Text>

      <Text size="sm">
        <b>
          <FormattedMessage id="account.shares.table.expiresAt" />:{" "}
        </b>
        {formattedExpiration}
      </Text>
      <Divider />
      <CopyTextField link={link} toggleQR={handleToggleQR} />
      <Collapse expanded={showQR}>
        <QRCode link={link} />
      </Collapse>
      <Divider />
      <Text size="sm">
        <b>
          <FormattedMessage id="account.shares.table.size" />:{" "}
        </b>
        {formattedShareSize} / {formattedMaxShareSize} (
        {shareSizeProgress.toFixed(1)}%)
      </Text>

      <Flex align="center" justify="center">
        {shareSizeRatio < 0.1 && (
          <Text size="xs" style={{ marginRight: "4px" }}>
            {formattedShareSize}
          </Text>
        )}
        <Progress.Root
          style={{
            width: shareSizeRatio < 0.1 ? "70%" : "80%",
          }}
          size="xl"
          radius="xl"
        >
          <Progress.Section value={shareSizeProgress}>
            {shareSizeRatio >= 0.1 && (
              <Progress.Label>{formattedShareSize}</Progress.Label>
            )}
          </Progress.Section>
        </Progress.Root>
        <Text size="xs" style={{ marginLeft: "4px" }}>
          {formattedMaxShareSize}
        </Text>
      </Flex>
      {isAdmin && accessLog.entries.length > 0 && (
        <>
          <Divider />
          <Group justify="space-between">
            <Text size="sm" fw={700}>
              <FormattedMessage id="account.shares.modal.accessLog.title" />
            </Text>
            <Text size="xs" c="dimmed">
              <FormattedMessage
                id="account.shares.modal.accessLog.totalEvents"
                values={{ count: accessLog.totalEvents }}
              />
            </Text>
          </Group>
          <Box sx={{ maxHeight: 220, overflowY: "auto" }}>
            <Stack gap={4}>
              {accessLog.entries.map((entry, i) => (
                <Group key={i} justify="space-between" gap="xs" wrap="nowrap">
                  <Badge
                    size="sm"
                    color={entry.event === "CREATED" ? "blue" : "gray"}
                    variant="light"
                  >
                    {entry.event === "CREATED"
                      ? t("account.shares.modal.accessLog.created")
                      : t("account.shares.modal.accessLog.viewed")}
                  </Badge>
                  <Group gap={4} wrap="nowrap">
                    <Text size="sm">{entry.ip}</Text>
                    {/* a masked address cannot be looked up */}
                    {!entry.ip.includes("*") && (
                      <>
                        <HoverTip
                          label={t(
                            "account.shares.modal.accessLog.lookup.ipinfo",
                          )}
                        >
                          <ActionIcon
                            component="a"
                            href={`https://ipinfo.io/${entry.ip}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={t(
                              "account.shares.modal.accessLog.lookup.ipinfo",
                            )}
                            color="blue"
                            variant="light"
                            size={22}
                          >
                            <TbInfoCircle size={14} />
                          </ActionIcon>
                        </HoverTip>
                        <HoverTip
                          label={t(
                            "account.shares.modal.accessLog.lookup.virustotal",
                          )}
                        >
                          <ActionIcon
                            component="a"
                            href={`https://www.virustotal.com/gui/ip-address/${entry.ip}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={t(
                              "account.shares.modal.accessLog.lookup.virustotal",
                            )}
                            color="orange"
                            variant="light"
                            size={22}
                          >
                            <TbVirusSearch size={14} />
                          </ActionIcon>
                        </HoverTip>
                      </>
                    )}
                  </Group>
                  {entry.count > 1 && (
                    <Badge size="sm" color="grape" variant="outline">
                      x{entry.count}
                    </Badge>
                  )}
                  <Text
                    size="xs"
                    c="dimmed"
                    sx={{ marginLeft: "auto", whiteSpace: "nowrap" }}
                  >
                    {moment(entry.lastSeen).format("lll")}
                  </Text>
                </Group>
              ))}
            </Stack>
          </Box>
        </>
      )}
      <Button variant="light" onClick={() => setIsEditing(true)}>
        {t("common.button.edit")}
      </Button>
    </Stack>
  );
};

const formatDateTimeLocal = (date: Date) => {
  return moment(date).format("YYYY-MM-DDTHH:mm");
};

const EditShareBody = ({
  share,
  maxExpiration,
  onCancel,
  onShareUpdated,
}: {
  share: MyShare;
  maxExpiration?: Timespan;
  onCancel: () => void;
  onShareUpdated: (share: MyShare) => void;
}) => {
  const t = translateOutsideContext();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isPermanentShare = moment(share.expiration).unix() === 0;
  const security = share.security ?? {
    passwordProtected: false,
    maxViews: undefined,
  };

  const validationSchema = yup.object().shape({
    name: yup
      .string()
      .transform((value) => value || undefined)
      .min(3, t("common.error.too-short", { length: 3 }))
      .max(30, t("common.error.too-long", { length: 30 })),
    description: yup
      .string()
      .transform((value) => value || undefined)
      .max(512, t("common.error.too-long", { length: 512 })),
    password: yup
      .string()
      .transform((value) => value || undefined)
      .min(3, t("common.error.too-short", { length: 3 }))
      .max(30, t("common.error.too-long", { length: 30 })),
    maxViews: yup
      .number()
      .nullable()
      .transform((value) => value || undefined)
      .min(1, t("common.error.number-too-small", { min: 1 })),
  });

  const form = useForm({
    initialValues: {
      name: share.name || "",
      description: share.description || "",
      expiration: isPermanentShare
        ? formatDateTimeLocal(moment().add(1, "day").toDate())
        : formatDateTimeLocal(share.expiration),
      never_expires: isPermanentShare,
      password: "",
      removePassword: false,
      maxViews: security.maxViews || undefined,
    },
    validate: yupResolver(validationSchema),
  });

  const onSubmit = form.onSubmit(async (values) => {
    const expirationDate = moment(values.expiration);

    if (!values.never_expires && !expirationDate.isValid()) {
      form.setFieldError("expiration", t("common.error.field-required"));
      return;
    }

    if (
      !values.never_expires &&
      maxExpiration &&
      maxExpiration.value !== 0 &&
      expirationDate.isAfter(
        moment().add(maxExpiration.value, maxExpiration.unit),
      )
    ) {
      form.setFieldError(
        "expiration",
        t("upload.modal.expires.error.too-long", {
          max: moment
            .duration(maxExpiration.value, maxExpiration.unit)
            .humanize(),
        }),
      );
      return;
    }

    const updateShare: UpdateShare = {
      name: values.name || null,
      description: values.description || null,
      expiration: values.never_expires ? "never" : expirationDate.toISOString(),
      security: {
        password: share.security?.restrictToRecipients
          ? undefined
          : values.password || undefined,
        removePassword: values.removePassword,
        maxViews: values.maxViews || null,
      },
    };

    setIsSubmitting(true);
    try {
      const updatedShare = await shareService.update(share.id, updateShare);
      toast.success(t("share.edit.notify.save-success"));
      onShareUpdated(updatedShare);
    } catch (e) {
      toast.axiosError(e);
    } finally {
      setIsSubmitting(false);
    }
  });

  return (
    <form onSubmit={onSubmit}>
      <Stack align="stretch">
        <TextInput
          variant="filled"
          label={t("account.shares.table.name")}
          placeholder={t(
            "upload.modal.accordion.name-and-description.name.placeholder",
          )}
          {...form.getInputProps("name")}
        />
        <Textarea
          variant="filled"
          label={t("account.shares.table.description")}
          placeholder={t(
            "upload.modal.accordion.name-and-description.description.placeholder",
          )}
          {...form.getInputProps("description")}
        />
        <TextInput
          variant="filled"
          type="datetime-local"
          label={t("account.shares.table.expiresAt")}
          disabled={form.values.never_expires}
          {...form.getInputProps("expiration")}
        />
        {(!maxExpiration || maxExpiration.value === 0) && (
          <Checkbox
            label={t("upload.modal.expires.never-long")}
            {...form.getInputProps("never_expires", { type: "checkbox" })}
          />
        )}
        <Divider />
        <SharePassword
          onGenerate={(value) => form.setFieldValue("password", value)}
          variant="filled"
          label={t("upload.modal.accordion.security.password.label")}
          placeholder={
            security.passwordProtected
              ? t("account.shares.modal.edit.password.keep")
              : t("upload.modal.accordion.security.password.placeholder")
          }
          autoComplete="new-password"
          disabled={
            form.values.removePassword || share.security?.restrictToRecipients
          }
          {...form.getInputProps("password")}
        />
        {security.passwordProtected && (
          <Checkbox
            label={t("account.shares.modal.edit.password.remove")}
            {...form.getInputProps("removePassword", { type: "checkbox" })}
          />
        )}
        <NumberInput
          min={1}
          inputMode="numeric"
          variant="filled"
          placeholder={t(
            "upload.modal.accordion.security.max-views.placeholder",
          )}
          label={t("upload.modal.accordion.security.max-views.label")}
          {...form.getInputProps("maxViews")}
        />
        <Group justify="flex-end">
          <Button variant="default" onClick={onCancel}>
            {t("common.button.cancel")}
          </Button>
          <Button type="submit" loading={isSubmitting}>
            {t("common.button.save")}
          </Button>
        </Group>
      </Stack>
    </form>
  );
};

export default showShareInformationsModal;
