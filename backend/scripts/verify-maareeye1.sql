set pagesize 200
set linesize 200
column object_type format a20
column object_name format a35

select object_type, count(*) as object_count
  from user_objects
 where object_type in ('TABLE', 'VIEW', 'SEQUENCE', 'TRIGGER', 'FUNCTION', 'PACKAGE', 'PACKAGE BODY')
 group by object_type
 order by object_type;

select 'USERS' as table_name, count(*) as row_count from users
union all
select 'BUDGET_TYPES', count(*) from budget_types
union all
select 'CATEGORIES', count(*) from categories
union all
select 'BUDGETS', count(*) from budgets
union all
select 'EXPENSES', count(*) from expenses
union all
select 'BUDGET_ALERTS', count(*) from budget_alerts;

select object_type, object_name, status
  from user_objects
 where object_type in ('VIEW', 'FUNCTION', 'PACKAGE', 'PACKAGE BODY', 'TRIGGER')
 order by object_type, object_name;

exit
