-- Row Level Security policies and enabling RLS

-- Enable RLS on tables that require it
ALTER TABLE public."AttendanceEvents" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."AttendancePolicies" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."EmployeePolicyHistory" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."EmployeeReportingStructure" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."EmployeeRoles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Employees" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."ExceptionDays" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."JobTitles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."MissingEntryRequests" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."ReportingRelationshipTypes" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Roles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Teams" ENABLE ROW LEVEL SECURITY;

CREATE POLICY employeeroles_select_policy ON public."EmployeeRoles" FOR r TO public USING (((employee_id = get_employee_id_bigint()) OR (auth.role() = 'authenticated'::text)));
CREATE POLICY requests_update_own ON public."MissingEntryRequests" FOR w TO public USING (((employee_id = get_employee_id()) AND (status = 'PENDING'::request_status))) WITH CHECK (((employee_id = get_employee_id()) AND (status = 'PENDING'::request_status)));
CREATE POLICY requests_insert_own ON public."MissingEntryRequests" FOR a TO public  WITH CHECK ((employee_id = get_employee_id_bigint()));
CREATE POLICY "Admins can manage policy history" ON public."EmployeePolicyHistory" FOR * TO public USING ((EXISTS ( SELECT 1
   FROM (("EmployeeRoles" er
     JOIN "Roles" r ON ((er.role_id = r.role_id)))
     JOIN "Employees" e ON ((er.employee_id = e.employee_id)))
  WHERE (((e.email)::text = (auth.jwt() ->> 'email'::text)) AND ((r.role_name)::text = 'Admin'::text)))));
CREATE POLICY "Employees can view own policy history" ON public."EmployeePolicyHistory" FOR r TO public USING ((employee_id = ( SELECT "Employees".employee_id
   FROM "Employees"
  WHERE (("Employees".email)::text = (auth.jwt() ->> 'email'::text)))));
CREATE POLICY "Approvers can view team policy history" ON public."EmployeePolicyHistory" FOR r TO public USING ((employee_id IN ( SELECT ers.employee_id
   FROM (("EmployeeReportingStructure" ers
     JOIN "ReportingRelationshipTypes" rrt ON ((ers.relationship_type_id = rrt.relationship_type_id)))
     JOIN "Employees" e ON ((ers.reports_to_employee_id = e.employee_id)))
  WHERE (((e.email)::text = (auth.jwt() ->> 'email'::text)) AND (rrt.used_for_attendance = true)))));
CREATE POLICY allow_read_for_authenticated ON public."Teams" FOR r TO public USING ((auth.role() = 'authenticated'::text));
CREATE POLICY allow_admin_all ON public."Teams" FOR * TO public USING (is_admin());
CREATE POLICY requests_update_approver ON public."MissingEntryRequests" FOR w TO public USING (can_approve_for(employee_id));
CREATE POLICY employees_insert_admin ON public."Employees" FOR a TO authenticated  WITH CHECK (is_admin());
CREATE POLICY employees_update_admin ON public."Employees" FOR w TO authenticated USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY employees_delete_admin ON public."Employees" FOR d TO authenticated USING (is_admin());
CREATE POLICY ref_data_select_authenticated ON public."JobTitles" FOR r TO public USING ((( SELECT auth.role() AS role) = 'authenticated'::text));
CREATE POLICY ref_data_select_authenticated ON public."Teams" FOR r TO public USING ((( SELECT auth.role() AS role) = 'authenticated'::text));
CREATE POLICY ref_data_select_authenticated ON public."AttendancePolicies" FOR r TO public USING ((( SELECT auth.role() AS role) = 'authenticated'::text));
CREATE POLICY ref_data_select_authenticated ON public."Roles" FOR r TO public USING ((( SELECT auth.role() AS role) = 'authenticated'::text));
CREATE POLICY ref_data_select_authenticated ON public."ReportingRelationshipTypes" FOR r TO public USING ((( SELECT auth.role() AS role) = 'authenticated'::text));
CREATE POLICY ref_data_select_authenticated ON public."ExceptionDays" FOR r TO public USING ((( SELECT auth.role() AS role) = 'authenticated'::text));
CREATE POLICY employeeroles_insert_admin ON public."EmployeeRoles" FOR a TO authenticated  WITH CHECK (is_admin());
CREATE POLICY employeeroles_update_admin ON public."EmployeeRoles" FOR w TO authenticated USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY employeeroles_delete_admin ON public."EmployeeRoles" FOR d TO authenticated USING (is_admin());
CREATE POLICY reporting_insert_admin ON public."EmployeeReportingStructure" FOR a TO authenticated  WITH CHECK (is_admin());
CREATE POLICY employees_select_combined ON public."Employees" FOR r TO public USING ((((email)::text = auth.email()) OR is_admin() OR (EXISTS ( SELECT 1
   FROM "EmployeeReportingStructure" ers
  WHERE ((ers.employee_id = "Employees".employee_id) AND (ers.reports_to_employee_id = get_employee_id_bigint()))))));
CREATE POLICY reporting_update_admin ON public."EmployeeReportingStructure" FOR w TO authenticated USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY reporting_delete_admin ON public."EmployeeReportingStructure" FOR d TO authenticated USING (is_admin());
CREATE POLICY jobtitles_insert_admin ON public."JobTitles" FOR a TO authenticated  WITH CHECK (is_admin());
CREATE POLICY jobtitles_update_admin ON public."JobTitles" FOR w TO authenticated USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY jobtitles_delete_admin ON public."JobTitles" FOR d TO authenticated USING (is_admin());
CREATE POLICY roles_insert_admin ON public."Roles" FOR a TO authenticated  WITH CHECK (is_admin());
CREATE POLICY roles_update_admin ON public."Roles" FOR w TO authenticated USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY roles_delete_admin ON public."Roles" FOR d TO authenticated USING (is_admin());
CREATE POLICY attendancepolicies_insert_admin ON public."AttendancePolicies" FOR a TO authenticated  WITH CHECK (is_admin());
CREATE POLICY attendancepolicies_update_admin ON public."AttendancePolicies" FOR w TO authenticated USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY attendancepolicies_delete_admin ON public."AttendancePolicies" FOR d TO authenticated USING (is_admin());
CREATE POLICY reportingtypes_select_authenticated ON public."ReportingRelationshipTypes" FOR r TO authenticated USING (true);
CREATE POLICY reportingtypes_insert_admin ON public."ReportingRelationshipTypes" FOR a TO authenticated  WITH CHECK (is_admin());
CREATE POLICY reportingtypes_update_admin ON public."ReportingRelationshipTypes" FOR w TO authenticated USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY reportingtypes_delete_admin ON public."ReportingRelationshipTypes" FOR d TO authenticated USING (is_admin());
CREATE POLICY exceptiondays_insert_admin ON public."ExceptionDays" FOR a TO authenticated  WITH CHECK (is_admin());
CREATE POLICY attendance_select_combined ON public."AttendanceEvents" FOR r TO public USING (((employee_id = get_employee_id_bigint()) OR is_admin() OR (EXISTS ( SELECT 1
   FROM "EmployeeReportingStructure" ers
  WHERE ((ers.employee_id = "AttendanceEvents".employee_id) AND (ers.reports_to_employee_id = get_employee_id_bigint()))))));
CREATE POLICY attendance_insert_combined ON public."AttendanceEvents" FOR a TO public  WITH CHECK (((employee_id = get_employee_id_bigint()) OR is_admin()));
CREATE POLICY requests_select_combined ON public."MissingEntryRequests" FOR r TO public USING (((employee_id = get_employee_id_bigint()) OR (EXISTS ( SELECT 1
   FROM "EmployeeReportingStructure" ers
  WHERE ((ers.employee_id = "MissingEntryRequests".employee_id) AND (ers.reports_to_employee_id = get_employee_id_bigint())))) OR is_admin()));
CREATE POLICY reporting_select_combined ON public."EmployeeReportingStructure" FOR r TO public USING (((employee_id = get_employee_id_bigint()) OR (reports_to_employee_id = get_employee_id_bigint()) OR is_admin()));
CREATE POLICY exceptiondays_update_admin ON public."ExceptionDays" FOR w TO authenticated USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY exceptiondays_delete_admin ON public."ExceptionDays" FOR d TO authenticated USING (is_admin());
-- Row Level Security policies and enabling RLS

-- Enable RLS on tables that require it
ALTER TABLE public."AttendanceEvents" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."AttendancePolicies" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."EmployeePolicyHistory" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."EmployeeReportingStructure" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."EmployeeRoles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Employees" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."ExceptionDays" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."JobTitles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."MissingEntryRequests" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."ReportingRelationshipTypes" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Roles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Teams" ENABLE ROW LEVEL SECURITY;

-- AttendanceEvents policies
CREATE POLICY IF NOT EXISTS attendance_insert_combined ON public."AttendanceEvents"
  FOR INSERT
  TO public
  WITH CHECK (
    (employee_id = public.get_employee_id_bigint()) OR public.is_admin()
  );

CREATE POLICY IF NOT EXISTS attendance_select_combined ON public."AttendanceEvents"
  FOR SELECT
  TO public
  USING (
    (employee_id = public.get_employee_id_bigint()) OR public.is_admin()
    OR (EXISTS (
      SELECT 1 FROM public."EmployeeReportingStructure" ers
      WHERE ers.employee_id = public."AttendanceEvents".employee_id
        AND ers.reports_to_employee_id = public.get_employee_id_bigint()
    ))
  );

-- AttendancePolicies policies
CREATE POLICY IF NOT EXISTS attendancepolicies_insert_admin ON public."AttendancePolicies"
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY IF NOT EXISTS attendancepolicies_update_admin ON public."AttendancePolicies"
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY IF NOT EXISTS attendancepolicies_delete_admin ON public."AttendancePolicies"
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

CREATE POLICY IF NOT EXISTS ref_data_select_authenticated ON public."AttendancePolicies"
  FOR SELECT
  TO public
  USING ((SELECT auth.role() AS role) = 'authenticated');

-- EmployeePolicyHistory policies
CREATE POLICY IF NOT EXISTS employeepolicyhistory_admin_manage ON public."EmployeePolicyHistory"
  FOR ALL
  TO public
  USING (EXISTS (
    SELECT 1 FROM public."EmployeeRoles" er
    JOIN public."Roles" r ON er.role_id = r.role_id
    JOIN public."Employees" e ON er.employee_id = e.employee_id
    WHERE e.email = auth.email() AND r.role_name = 'Admin'
  ));

CREATE POLICY IF NOT EXISTS employeepolicyhistory_approver_view ON public."EmployeePolicyHistory"
  FOR SELECT
  TO public
  USING (
    employee_id IN (
      SELECT ers.employee_id FROM public."EmployeeReportingStructure" ers
      JOIN public."ReportingRelationshipTypes" rrt ON ers.relationship_type_id = rrt.relationship_type_id
      JOIN public."Employees" e ON ers.reports_to_employee_id = e.employee_id
      WHERE e.email = auth.email() AND rrt.used_for_attendance = true
    )
  );

CREATE POLICY IF NOT EXISTS employeepolicyhistory_self_view ON public."EmployeePolicyHistory"
  FOR SELECT
  TO public
  USING (
    employee_id = (
      SELECT "Employees".employee_id FROM public."Employees" WHERE "Employees".email = auth.jwt() ->> 'email'
    )
  );

-- EmployeeReportingStructure policies
CREATE POLICY IF NOT EXISTS reporting_select_combined ON public."EmployeeReportingStructure"
  FOR SELECT
  TO public
  USING (
    (employee_id = public.get_employee_id_bigint()) OR (reports_to_employee_id = public.get_employee_id_bigint()) OR public.is_admin()
  );

CREATE POLICY IF NOT EXISTS reporting_insert_admin ON public."EmployeeReportingStructure"
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY IF NOT EXISTS reporting_update_admin ON public."EmployeeReportingStructure"
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY IF NOT EXISTS reporting_delete_admin ON public."EmployeeReportingStructure"
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- EmployeeRoles policies
CREATE POLICY IF NOT EXISTS employeeroles_select_policy ON public."EmployeeRoles"
  FOR SELECT
  TO public
  USING ((employee_id = public.get_employee_id_bigint()) OR (auth.role() = 'authenticated'));

CREATE POLICY IF NOT EXISTS employeeroles_insert_admin ON public."EmployeeRoles"
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY IF NOT EXISTS employeeroles_update_admin ON public."EmployeeRoles"
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY IF NOT EXISTS employeeroles_delete_admin ON public."EmployeeRoles"
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- Employees policies
CREATE POLICY IF NOT EXISTS employees_select_combined ON public."Employees"
  FOR SELECT
  TO public
  USING (
    (email = auth.email()) OR public.is_admin()
    OR (EXISTS (
      SELECT 1 FROM public."EmployeeReportingStructure" ers
      WHERE ers.employee_id = public."Employees".employee_id AND ers.reports_to_employee_id = public.get_employee_id_bigint()
    ))
  );

CREATE POLICY IF NOT EXISTS employees_insert_admin ON public."Employees"
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY IF NOT EXISTS employees_update_admin ON public."Employees"
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY IF NOT EXISTS employees_delete_admin ON public."Employees"
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- MissingEntryRequests policies
CREATE POLICY IF NOT EXISTS requests_insert_own ON public."MissingEntryRequests"
  FOR INSERT
  TO public
  WITH CHECK (employee_id = public.get_employee_id_bigint());

CREATE POLICY IF NOT EXISTS requests_select_combined ON public."MissingEntryRequests"
  FOR SELECT
  TO public
  USING (
    (employee_id = public.get_employee_id_bigint())
    OR (EXISTS (
      SELECT 1 FROM public."EmployeeReportingStructure" ers
      WHERE ers.employee_id = public."MissingEntryRequests".employee_id AND ers.reports_to_employee_id = public.get_employee_id_bigint()
    ))
    OR public.is_admin()
  );

CREATE POLICY IF NOT EXISTS requests_update_approver ON public."MissingEntryRequests"
  FOR UPDATE
  TO public
  USING (public.can_approve_for(employee_id));

CREATE POLICY IF NOT EXISTS requests_update_own ON public."MissingEntryRequests"
  FOR UPDATE
  TO public
  USING ((employee_id = public.get_employee_id()) AND (status = 'PENDING'::request_status))
  WITH CHECK ((employee_id = public.get_employee_id()) AND (status = 'PENDING'::request_status));

-- ReportingRelationshipTypes, Roles, Teams, JobTitles, ExceptionDays: admin insert/update/delete, authenticated select
CREATE POLICY IF NOT EXISTS ref_data_select_authenticated ON public."ReportingRelationshipTypes"
  FOR SELECT
  TO public
  USING ((SELECT auth.role() AS role) = 'authenticated');

CREATE POLICY IF NOT EXISTS reportingtypes_insert_admin ON public."ReportingRelationshipTypes"
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY IF NOT EXISTS reportingtypes_update_admin ON public."ReportingRelationshipTypes"
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY IF NOT EXISTS reportingtypes_delete_admin ON public."ReportingRelationshipTypes"
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- Roles table policies
CREATE POLICY IF NOT EXISTS roles_admin_manage ON public."Roles"
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Teams policies
CREATE POLICY IF NOT EXISTS allow_admin_all ON public."Teams"
  FOR ALL
  TO public
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY IF NOT EXISTS allow_read_for_authenticated ON public."Teams"
  FOR SELECT
  TO public
  USING ((auth.role() = 'authenticated'));
