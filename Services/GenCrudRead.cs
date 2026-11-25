using Base.Enums;
using Base.Models;
using BaseWeb.Models;
using BaseWeb.Services;
using Newtonsoft.Json.Linq;

namespace DbAdm.Services
{
    public class GenCrudRead
    {
        private readonly ReadDto _readDto = new()
        {
            ReadSql = @"
select 
    c.Id, c.Status, c.ProgCode, c.ProgName, c.IsUi,
    p.Code as ProjectCode,
    p.Name as ProjectName,
    c.Created
from dbo.Crud c
join dbo.Project p on p.Id=c.ProjectId
order by p.Id, c.ProgName
",
            TableAs = "c",
            Items = [
                new() { Fid = "ProjectId" },
                new() { Fid = "ProgCode", Op = QitemOpEstr.Like },
                //new() { Fid = "Status" },
            ],
        };

        public async Task<JObject?> GetPageA(string ctrl, DtDto dt)
        {
            return await new CrudReadSvc().GetPageA(_readDto, dt, ctrl);
        }

    } //class
}
