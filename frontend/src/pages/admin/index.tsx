import { Alert, Center, Grid, Paper, Stack, Text, Title } from "@mantine/core";
import { createStyles } from "@mantine/emotion";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  TbChartBar,
  TbShield,
  TbLink,
  TbList,
  TbRefresh,
  TbSettings,
  TbUsers,
} from "react-icons/tb";
import { FormattedMessage } from "react-intl";
import Meta from "../../components/Meta";
import useTranslate from "../../hooks/useTranslate.hook";
import configService from "../../services/config.service";
import systemService from "../../services/system.service";
import { shortCommit } from "../../utils/buildCommit";
import { REPOSITORY_URL } from "../../utils/repository.util";

const useStyles = createStyles((theme) => ({
  item: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    textAlign: "center",
    height: 90,
    "&:hover": {
      boxShadow: `${theme.shadows.sm} !important`,
      transform: "scale(1.01)",
    },
  },
}));

const buildCommit = shortCommit(process.env.BUILD_COMMIT);

const Admin = () => {
  const { classes, theme } = useStyles();
  const t = useTranslate();

  const [managementOptions, setManagementOptions] = useState([
    {
      title: t("admin.button.users"),
      icon: TbUsers,
      route: "/admin/users",
    },
    {
      title: t("admin.button.shares"),
      icon: TbLink,
      route: "/admin/shares",
    },
    {
      title: t("admin.button.config"),
      icon: TbSettings,
      route: "/admin/config/general",
    },
    {
      title: t("admin.button.auditLogs"),
      icon: TbList,
      route: "/admin/audit-logs",
    },
    {
      title: t("admin.button.stats"),
      icon: TbChartBar,
      route: "/admin/stats",
    },
    {
      title: t("admin.button.s31"),
      icon: TbShield,
      route: "/admin/s31",
    },
  ]);

  const [scannerMissing, setScannerMissing] = useState(false);

  useEffect(() => {
    systemService
      .isScannerMissing()
      .then(setScannerMissing)
      .catch(() => undefined);
    configService
      .isNewReleaseAvailable()
      .then((isNewReleaseAvailable) => {
        if (isNewReleaseAvailable) {
          setManagementOptions([
            ...managementOptions,
            {
              title: "Update",
              icon: TbRefresh,
              route: `${REPOSITORY_URL}/releases/latest`,
            },
          ]);
        }
      })
      .catch();
  }, []);

  return (
    <>
      <Meta title={t("admin.title")} />
      <Title mb={30} order={3}>
        <FormattedMessage id="admin.title" />
      </Title>
      {scannerMissing && (
        <Alert color="orange" mb="md">
          <FormattedMessage id="admin.scannerMissing" />
        </Alert>
      )}
      <Stack justify="space-between" style={{ height: "calc(100vh - 180px)" }}>
        <Paper withBorder p={40}>
          <Grid>
            {managementOptions.map((item) => {
              return (
                <Grid.Col span={{ base: 12, xs: 6 }} key={item.route}>
                  <Paper
                    withBorder
                    component={Link}
                    prefetch={item.route === "/admin/s31" ? false : undefined}
                    href={item.route}
                    key={item.title}
                    className={classes.item}
                  >
                    <item.icon
                      color={
                        theme.colors[theme.primaryColor][
                          theme.other.colorScheme === "dark" ? 3 : 7
                        ]
                      }
                      size={35}
                    />
                    <Text mt={7}>{item.title}</Text>
                  </Paper>
                </Grid.Col>
              );
            })}
          </Grid>
        </Paper>

        <Center>
          <Text size="xs" c="dimmed">
            <FormattedMessage id="admin.version" /> {process.env.VERSION}
            {buildCommit && ` (${buildCommit})`}
          </Text>
        </Center>
      </Stack>
    </>
  );
};

export default Admin;
