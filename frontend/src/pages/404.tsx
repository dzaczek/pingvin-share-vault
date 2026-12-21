import { Button, Container, Group, Title } from "@mantine/core";
import { createStyles } from "@mantine/emotion";
import Link from "next/link";
import { FormattedMessage } from "react-intl";
import ErrorTetris from "../components/error/ErrorTetris";
import Meta from "../components/Meta";
import useHomeHref from "../hooks/homeHref.hook";

const useStyles = createStyles((theme) => ({
  root: {
    paddingTop: 40,
    paddingBottom: 60,
  },

  label: {
    textAlign: "center",
    fontWeight: 900,
    fontSize: 110,
    lineHeight: 1,
    marginBottom: 4,
    color: theme.colors.gray[2],

    [`@media (max-width: ${theme.breakpoints.sm})`]: {
      fontSize: 72,
    },
  },
}));

const ErrorNotFound = () => {
  const { classes } = useStyles();
  const homeHref = useHomeHref();

  return (
    <>
      <Meta title="Not found" />
      <Container className={classes.root}>
        <div className={classes.label}>404</div>
        <Title ta="center" order={3} mb="xl">
          <FormattedMessage id="404.description" />
        </Title>

        <ErrorTetris digits={["4", "0", "4"]} />

        <Group justify="center" mt="xl">
          <Button component={Link} href={homeHref} variant="light">
            <FormattedMessage id="404.button.home" />
          </Button>
        </Group>
      </Container>
    </>
  );
};
export default ErrorNotFound;
