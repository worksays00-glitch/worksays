import React, { useState } from "react";
import { Text, View } from "react-native";
import { Card, Title, Action, Fields, ui } from "./native-ui";
import { useRows, write, type Row } from "./data";
const pipeline: Record<string, string[]> = {
  applied: ["shortlisted", "rejected"],
  shortlisted: ["interview", "rejected"],
  interview: ["offered", "rejected"],
  offered: ["hired", "rejected"],
};
export function Business({
  screen,
  user,
  me,
  openProfile,
}: {
  screen: string;
  user: string;
  me: Row;
  openProfile: (id: string) => void;
}) {
  const jobs = useRows("jobs"),
    applications = useRows("applications"),
    saved = useRows("saved_jobs", { user_id: user }),
    services = useRows("services"),
    bookings = useRows("bookings");
  const [filter, setFilter] = useState({ term: "", area: "" }),
    [savedOnly, setSavedOnly] = useState(false),
    [selected, setSelected] = useState("");
  const refresh = async () => {
    await Promise.all([
      jobs.refresh(),
      applications.refresh(),
      saved.refresh(),
      services.refresh(),
      bookings.refresh(),
    ]);
  };
  const change = async (
    t: string,
    op: "insert" | "update" | "delete",
    v: Row,
    m: Row = {},
  ) => {
    await write(t, op, v, m);
    await refresh();
  };
  const errors = [
    jobs.error,
    applications.error,
    saved.error,
    services.error,
    bookings.error,
  ].filter(Boolean);
  return (
    <View style={{ gap: 16 }}>
      <Title>
        {screen === "business"
          ? "Business workspace"
          : screen === "bookings"
            ? "My bookings"
            : screen === "services"
              ? "Services"
              : "Jobs & applications"}
      </Title>
      {errors.map((e, i) => (
        <Text key={i} style={ui.error}>
          {e}
        </Text>
      ))}
      <Action label="Refresh listings" secondary run={refresh} />
      {["jobs", "services"].includes(screen) && (
        <Card>
          <Fields
            fields={[
              { key: "term", label: "Search keyword", optional: true },
              { key: "area", label: "Area", optional: true },
            ]}
            label="Search"
            onSave={async (v) => setFilter({ term: v.term, area: v.area })}
          />
        </Card>
      )}
      {screen === "jobs" && (
        <>
          <Action
            secondary
            label={savedOnly ? "Show all jobs" : "Show saved jobs"}
            run={() => setSavedOnly(!savedOnly)}
          />
          {jobs.data
            .filter(
              (j) =>
                j.status === "open" &&
                `${j.title} ${j.company_name}`
                  .toLowerCase()
                  .includes(filter.term.toLowerCase()) &&
                j.city.toLowerCase().includes(filter.area.toLowerCase()) &&
                (!savedOnly || saved.data.some((s) => s.job_id === j.id)),
            )
            .map((j) => (
              <Card key={j.id}>
                <Title>{j.title}</Title>
                <Text style={ui.body}>
                  {j.company_name} · {j.city} · {j.job_type}
                </Text>
                <Text style={ui.body}>
                  ₹{j.salary_min}–₹{j.salary_max}
                </Text>
                <Text style={ui.body}>{j.description}</Text>
                <Action
                  secondary
                  label={
                    saved.data.some((s) => s.job_id === j.id)
                      ? "Unsave job"
                      : "Save job"
                  }
                  run={() =>
                    change(
                      "saved_jobs",
                      saved.data.some((s) => s.job_id === j.id)
                        ? "delete"
                        : "insert",
                      { user_id: user, job_id: j.id },
                      { user_id: user, job_id: j.id },
                    )
                  }
                />
                {j.employer_id !== user &&
                  !applications.data.some((a) => a.job_id === j.id) && (
                    <Fields
                      fields={[
                        {
                          key: "note",
                          label: "Application note",
                          optional: true,
                          multiline: true,
                        },
                      ]}
                      label="Apply for job"
                      onSave={(v) =>
                        change("applications", "insert", {
                          job_id: j.id,
                          applicant_id: user,
                          cover_note: v.note,
                          status: "applied",
                        })
                      }
                    />
                  )}
              </Card>
            ))}
          <Title>My applications</Title>
          {applications.data
            .filter((a) => a.applicant_id === user)
            .map((a) => (
              <Card key={a.id}>
                <Text>
                  {jobs.data.find((j) => j.id === a.job_id)?.title ??
                    "Job application"}{" "}
                  · {a.status}
                </Text>
                {!["withdrawn", "hired", "rejected"].includes(a.status) && (
                  <Action
                    label="Withdraw application"
                    secondary
                    run={() =>
                      change(
                        "applications",
                        "update",
                        { status: "withdrawn" },
                        { id: a.id },
                      )
                    }
                  />
                )}
              </Card>
            ))}
        </>
      )}
      {screen === "business" &&
        (me.account_type !== "employer" ? (
          <Text>
            An employer account is required to publish jobs. Existing customer
            accounts can continue using services and bookings.
          </Text>
        ) : (
          <>
            <Card>
              <Title>Post a job</Title>
              <Fields
                label="Publish job"
                fields={[
                  { key: "title", label: "Job title" },
                  {
                    key: "company_name",
                    label: "Company / crew name",
                    value: me.display_name,
                  },
                  { key: "city", label: "Area", value: me.city },
                  {
                    key: "description",
                    label: "Job description",
                    multiline: true,
                  },
                  { key: "salary_min", label: "Minimum pay INR", number: true },
                  { key: "salary_max", label: "Maximum pay INR", number: true },
                  {
                    key: "job_type",
                    label: "Work type",
                    choices: [
                      "Full-time",
                      "Part-time",
                      "Contract",
                      "Daily wage",
                      "Apprenticeship",
                    ],
                  },
                ]}
                onSave={async (v) => {
                  if (v.title.length < 4 || v.description.length < 20)
                    throw new Error(
                      "Use a title of 4+ characters and description of 20+ characters.",
                    );
                  await change("jobs", "insert", {
                    ...v,
                    salary_min: Number(v.salary_min),
                    salary_max: Number(v.salary_max),
                    employer_id: user,
                    status: "open",
                  });
                }}
              />
            </Card>
            {jobs.data
              .filter((j) => j.employer_id === user)
              .map((j) => (
                <Card key={j.id}>
                  <Title>{j.title}</Title>
                  <Text>{j.status}</Text>
                  <Action
                    label={j.status === "open" ? "Pause job" : "Reopen job"}
                    secondary
                    run={() =>
                      change(
                        "jobs",
                        "update",
                        { status: j.status === "open" ? "paused" : "open" },
                        { id: j.id },
                      )
                    }
                  />
                  <Action
                    label="Close job"
                    secondary
                    disabled={j.status === "closed"}
                    run={() =>
                      change(
                        "jobs",
                        "update",
                        { status: "closed" },
                        { id: j.id },
                      )
                    }
                  />
                  {applications.data
                    .filter((a) => a.job_id === j.id)
                    .map((a) => (
                      <Card key={a.id}>
                        <Text>
                          {a.cover_note || "No cover note"} · {a.status}
                        </Text>
                        <Action
                          label="View applicant"
                          secondary
                          run={() => openProfile(a.applicant_id)}
                        />
                        {(pipeline[a.status] ?? []).map((status) => (
                          <Action
                            key={status}
                            label={"Mark " + status}
                            run={() =>
                              change(
                                "applications",
                                "update",
                                { status },
                                { id: a.id },
                              )
                            }
                          />
                        ))}
                      </Card>
                    ))}
                </Card>
              ))}
          </>
        ))}
      {screen === "services" && (
        <>
          {me.account_type === "worker" && (
            <Card>
              <Title>Offer a service</Title>
              <Fields
                label="Publish service"
                fields={[
                  { key: "title", label: "Service title" },
                  { key: "description", label: "Description", multiline: true },
                  { key: "city", label: "Area", value: me.city },
                  { key: "price", label: "Starting price INR", number: true },
                ]}
                onSave={(v) =>
                  change("services", "insert", {
                    ...v,
                    price: Number(v.price),
                    worker_id: user,
                  })
                }
              />
            </Card>
          )}
          {services.data
            .filter(
              (s) =>
                `${s.title} ${s.description}`
                  .toLowerCase()
                  .includes(filter.term.toLowerCase()) &&
                s.city.toLowerCase().includes(filter.area.toLowerCase()),
            )
            .map((s) => (
              <Card key={s.id}>
                <Title>{s.title}</Title>
                <Text style={ui.body}>{s.description}</Text>
                <Text>
                  {s.city} · From ₹{s.price}
                </Text>
                <Action
                  label="View worker"
                  secondary
                  run={() => openProfile(s.worker_id)}
                />
                {s.worker_id !== user && (
                  <Action
                    label="Request booking"
                    run={() => setSelected(s.id)}
                  />
                )}{" "}
                {selected === s.id && (
                  <Fields
                    fields={[
                      {
                        key: "description",
                        label: "Describe the work",
                        multiline: true,
                      },
                      {
                        key: "scheduled_date",
                        label: "Preferred date YYYY-MM-DD",
                      },
                    ]}
                    label="Send booking request"
                    onSave={async (v) => {
                      if (!/^\d{4}-\d{2}-\d{2}$/.test(v.scheduled_date))
                        throw new Error("Use YYYY-MM-DD.");
                      await change("bookings", "insert", {
                        ...v,
                        service_id: s.id,
                        worker_id: s.worker_id,
                        customer_id: user,
                        status: "requested",
                      });
                      setSelected("");
                    }}
                  />
                )}
              </Card>
            ))}
        </>
      )}
      {screen === "bookings" &&
        bookings.data.map((b) => {
          const next: Record<string, string[]> = {
            requested: ["accepted", "cancelled"],
            accepted: ["in_progress", "cancelled", "disputed"],
            in_progress: ["completed", "disputed"],
          };
          return (
            <Card key={b.id}>
              <Title>
                {services.data.find((s) => s.id === b.service_id)?.title ??
                  "Service booking"}
              </Title>
              <Text>{b.description}</Text>
              <Text>
                {b.scheduled_date} · {b.status}
              </Text>
              {(next[b.status] ?? [])
                .filter(
                  (s) =>
                    s === "cancelled" ||
                    s === "disputed" ||
                    (s === "completed"
                      ? b.customer_id === user
                      : b.worker_id === user),
                )
                .map((status) => (
                  <Action
                    key={status}
                    label={status.replaceAll("_", " ")}
                    run={() =>
                      change("bookings", "update", { status }, { id: b.id })
                    }
                  />
                ))}
            </Card>
          );
        })}
    </View>
  );
}
