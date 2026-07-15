using System.Data;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddSingleton<SqlRunner>();
builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy => policy.AllowAnyHeader().AllowAnyMethod().AllowAnyOrigin());
});

var app = builder.Build();
app.UseCors();
app.Use(async (context, next) =>
{
    var configuredKey = app.Configuration["VaRecon:ApiKey"];
    if (!string.IsNullOrWhiteSpace(configuredKey) && !context.Request.Path.StartsWithSegments("/health"))
    {
        var suppliedKey = context.Request.Headers["X-Api-Key"].FirstOrDefault();
        if (!string.Equals(configuredKey, suppliedKey, StringComparison.Ordinal))
        {
            context.Response.StatusCode = StatusCodes.Status401Unauthorized;
            await context.Response.WriteAsJsonAsync(new { message = "API key tidak valid." });
            return;
        }
    }

    await next();
});

app.MapGet("/health", () => Results.Ok(new
{
    status = "ok",
    service = "va-recon-api",
    time = DateTimeOffset.Now
}));

app.MapGet("/api/payment-milestones/{vaNo}", async (string vaNo, SqlRunner sql) =>
{
    var normalized = VaInput.Normalize(vaNo);
    if (normalized is null)
    {
        return Results.BadRequest(new { message = "Nomor VA wajib numeric dan minimal 7 digit." });
    }

    var args = new Dictionary<string, object?> { ["vaNo"] = normalized.Full, ["vaSuffix"] = normalized.Suffix };
    var tables = TableRefs.From(app.Configuration);
    var trxVaCkb = await SafeQuery(sql, "TRX_VA_CKB", """
        SELECT TOP (20) ID_TRX_VA, NOVA, NO_TRANSAKSI, NAMA, TOTAL, PAIDUP, CREATE_DATE, LAST_UPDATE, MEMBER_ID
        FROM {trxVaCkb} WITH (NOLOCK)
        WHERE NOVA = @vaNo
        ORDER BY LAST_UPDATE DESC
        """.Replace("{trxVaCkb}", tables.TrxVaCkb), args);

    var pembelianKit = await SafeQuery(sql, "PEMBELIAN_KIT", """
        SELECT TOP (20) leader_id, id_transaksi, tgl_transaksi, jumlah_beli, no_va, total
        FROM {pembelianKit} WITH (NOLOCK)
        WHERE no_va = @vaNo
        ORDER BY tgl_transaksi DESC
        """.Replace("{pembelianKit}", tables.PembelianKit), args);

    var mutasi = await SafeQuery(sql, "FMS_MUTASI", """
        SELECT TOP (20) MutasiId, MutasiTanggal, MutasiVADate, MutasiVAKodePT, MutasiVANomor, MutasiVAKet, [Status], MutasiUsedAmount
        FROM {mutasi} WITH (NOLOCK)
        WHERE MutasiVANomor = @vaSuffix
        ORDER BY MutasiVADate DESC, MutasiTanggal DESC
        """.Replace("{mutasi}", tables.Mutasi), args);

    var joinedFms = await SafeQuery(sql, "JOINED_FMS", """
        SELECT TOP (20)
            ROW_NUMBER() OVER(ORDER BY c.MutasiVADate ASC) AS No,
            a.leader_id AS No_ID,
            b.cnoagent AS KODE_AGEN,
            a.id_transaksi AS NO_ORDER,
            a.tgl_transaksi AS TGL_ORDER,
            a.jumlah_beli AS JUMLAH,
            a.no_va AS NO_VA,
            a.total AS NILAI_TRANSFER,
            c.MutasiVADate AS TGL_TRANSFER,
            b.cnoid AS NO_KTP,
            b.cemail AS EMAIL,
            b.cnama AS NAMA,
            b.cnonpwp AS NPWP,
            b.calamat AS ALAMAT
        FROM {pembelianKit} a WITH (NOLOCK)
        INNER JOIN {mutasi} c WITH (NOLOCK)
            ON a.no_va = c.MutasiVAKodePT + c.MutasiVANomor COLLATE DATABASE_DEFAULT
        LEFT JOIN {member} b WITH (NOLOCK)
            ON a.leader_id = b.cnombr
        WHERE c.[Status] = 'Valid'
          AND a.no_va = @vaNo
        ORDER BY c.MutasiVADate ASC
        """.Replace("{pembelianKit}", tables.PembelianKit).Replace("{mutasi}", tables.Mutasi).Replace("{member}", tables.Member), args);

    var trxStarterkit = await SafeQuery(sql, "TRX_STATERKIT", """
        SELECT TOP (20) *
        FROM {trxStarterkit} WITH (NOLOCK)
        WHERE NO_VA = @vaNo
        """.Replace("{trxStarterkit}", tables.TrxStarterkit), args);

    var trxStarterkitPaid = await SafeQuery(sql, "TRX_STATERKIT_PAID", """
        SELECT TOP (20) NO_TRANSAKSI, NO_VA, TGL_PEMBAYARAN, TGL_PROSES
        FROM {trxStarterkitPaid} WITH (NOLOCK)
        WHERE NO_VA = @vaNo
        ORDER BY TGL_PEMBAYARAN DESC
        """.Replace("{trxStarterkitPaid}", tables.TrxStarterkitPaid), args);

    var tblStarterkit = await SafeQuery(sql, "TBL_STATERKIT", """
        SELECT TOP (20) s.*
        FROM {tblStarterkit} s WITH (NOLOCK)
        INNER JOIN {pembelianKit} a WITH (NOLOCK)
            ON s.ID_TRANSAKSI = a.id_transaksi
        WHERE a.no_va = @vaNo
        """.Replace("{tblStarterkit}", tables.TblStarterkit).Replace("{pembelianKit}", tables.PembelianKit), args);

    var mstStarterkit = await SafeQuery(sql, "MST_STATERKIT", """
        SELECT TOP (20) m.*
        FROM {mstStarterkit} m WITH (NOLOCK)
        INNER JOIN {tblStarterkit} s WITH (NOLOCK)
            ON m.id_staterkit = s.id_staterkit
        INNER JOIN {pembelianKit} a WITH (NOLOCK)
            ON s.ID_TRANSAKSI = a.id_transaksi
        WHERE a.no_va = @vaNo
        """.Replace("{mstStarterkit}", tables.MstStarterkit).Replace("{tblStarterkit}", tables.TblStarterkit).Replace("{pembelianKit}", tables.PembelianKit), args);

    var bottlenecks = Diagnose(trxVaCkb, pembelianKit, mutasi, joinedFms, trxStarterkit, trxStarterkitPaid, tblStarterkit, mstStarterkit);

    return Results.Ok(new
    {
        vaNo = normalized.Full,
        vaSuffix = normalized.Suffix,
        bottlenecks,
        milestones = new
        {
            trxVaCkb,
            pembelianKit,
            mutasi,
            joinedFms,
            trxStarterkit,
            trxStarterkitPaid,
            tblStarterkit,
            mstStarterkit
        }
    });
});

static async Task<List<Dictionary<string, object?>>> SafeQuery(SqlRunner sql, string source, string sqlText, Dictionary<string, object?> args)
{
    try
    {
        return await sql.QueryAsync(sqlText, args);
    }
    catch (SqlException error) when (error.Number is 208 or 7202 or 7314)
    {
        return
        [
            new Dictionary<string, object?>(StringComparer.OrdinalIgnoreCase)
            {
                ["__source"] = source,
                ["__unavailable"] = true,
                ["__errorNumber"] = error.Number,
                ["__message"] = error.Message
            }
        ];
    }
}

app.MapGet("/api/mutasi", async (
    [FromQuery] DateTime? dateFrom,
    [FromQuery] DateTime? dateTo,
    [FromQuery] string? vaNo,
    [FromQuery] string? vaSuffix,
    [FromQuery] string? status,
    [FromQuery] int? pageSize,
    SqlRunner sql) =>
{
    var take = Math.Clamp(pageSize ?? 50, 1, 500);
    var suffix = !string.IsNullOrWhiteSpace(vaNo) ? VaInput.Normalize(vaNo)?.Suffix : VaInput.NormalizeSuffix(vaSuffix);
    var tables = TableRefs.From(app.Configuration);
    var where = new List<string>();
    var args = new Dictionary<string, object?> { ["take"] = take };

    if (dateFrom.HasValue)
    {
        where.Add("MutasiTanggal >= @dateFrom");
        args["dateFrom"] = dateFrom.Value.Date;
    }
    if (dateTo.HasValue)
    {
        where.Add("MutasiTanggal < @dateTo");
        args["dateTo"] = dateTo.Value.Date.AddDays(1);
    }
    if (!string.IsNullOrWhiteSpace(suffix))
    {
        where.Add("MutasiVANomor = @vaSuffix");
        args["vaSuffix"] = suffix;
    }
    if (!string.IsNullOrWhiteSpace(status))
    {
        where.Add("[Status] = @status");
        args["status"] = status.Trim();
    }

    var whereClause = where.Count > 0 ? "WHERE " + string.Join(" AND ", where) : "";
    var sqlText = """
        SELECT TOP (@take) MutasiId, MutasiTanggal, MutasiVADate, MutasiVAKodePT, MutasiVANomor, MutasiVAKet, [Status], MutasiUsedAmount
        FROM {mutasi} WITH (NOLOCK)
        {whereClause}
        ORDER BY MutasiTanggal DESC, MutasiId DESC
        """.Replace("{mutasi}", tables.Mutasi).Replace("{whereClause}", whereClause);

    return Results.Ok(new { data = await sql.QueryAsync(sqlText, args), pageSize = take });
});

app.MapPost("/api/mutasi", async (MutasiCreateRequest request, SqlRunner sql, IConfiguration configuration) =>
{
    var normalized = VaInput.Normalize(request.VaNo);
    if (normalized is null)
    {
        return Results.BadRequest(new { message = "Nomor VA wajib numeric dan minimal 7 digit." });
    }
    if (string.IsNullOrWhiteSpace(request.Reason))
    {
        return Results.BadRequest(new { message = "Reason wajib diisi untuk tambah mutasi manual." });
    }

    var dryRunDefault = configuration.GetValue("VaRecon:DefaultDryRun", true);
    var allowWrites = configuration.GetValue("VaRecon:AllowWrites", false);
    var dryRun = request.DryRun ?? dryRunDefault;
    if (!dryRun && !allowWrites)
    {
        return Results.StatusCode(StatusCodes.Status403Forbidden);
    }
    var tables = TableRefs.From(configuration);
    var mutasiId = string.IsNullOrWhiteSpace(request.MutasiId)
        ? $"MANUAL{DateTime.Now:yyyyMMddHHmmss}{normalized.Suffix}"
        : request.MutasiId.Trim();

    var duplicate = await sql.QueryAsync("""
        SELECT TOP (5) MutasiId, MutasiTanggal, MutasiVADate, MutasiVAKodePT, MutasiVANomor, MutasiVAKet, [Status], MutasiUsedAmount
        FROM {mutasi} WITH (NOLOCK)
        WHERE MutasiId = @mutasiId
           OR (MutasiVANomor = @vaSuffix AND CONVERT(date, MutasiTanggal) = CONVERT(date, @mutasiTanggal))
        ORDER BY MutasiTanggal DESC
        """.Replace("{mutasi}", tables.Mutasi), new Dictionary<string, object?>
    {
        ["mutasiId"] = mutasiId,
        ["vaSuffix"] = normalized.Suffix,
        ["mutasiTanggal"] = request.MutasiTanggal
    });

    if (duplicate.Count > 0)
    {
        return Results.Conflict(new
        {
            message = "Mutasi berpotensi duplikat. Gunakan koreksi VA jika mutasi sebenarnya sudah ada.",
            duplicate
        });
    }

    var amountColumn = configuration["VaRecon:MutasiAmountColumn"]?.Trim() ?? "";
    if (!string.IsNullOrWhiteSpace(amountColumn) && !Regex.IsMatch(amountColumn, "^[A-Za-z0-9_]+$"))
    {
        return Results.BadRequest(new { message = "Konfigurasi MutasiAmountColumn tidak valid." });
    }

    var columns = new List<string> { "MutasiId", "MutasiTanggal", "MutasiVADate", "MutasiVAKodePT", "MutasiVANomor", "MutasiVAKet", "Status", "MutasiUsedAmount" };
    var values = new List<string> { "@mutasiId", "@mutasiTanggal", "@mutasiVaDate", "@mutasiVaKodePt", "@mutasiVaNomor", "@mutasiVaKet", "@status", "@mutasiUsedAmount" };
    var args = new Dictionary<string, object?>
    {
        ["mutasiId"] = mutasiId,
        ["mutasiTanggal"] = request.MutasiTanggal,
        ["mutasiVaDate"] = request.MutasiVaDate ?? request.MutasiTanggal,
        ["mutasiVaKodePt"] = normalized.Prefix,
        ["mutasiVaNomor"] = normalized.Suffix,
        ["mutasiVaKet"] = request.MutasiVaKet ?? "",
        ["status"] = string.IsNullOrWhiteSpace(request.Status) ? "Valid" : request.Status.Trim(),
        ["mutasiUsedAmount"] = request.MutasiUsedAmount ?? 0
    };

    if (!string.IsNullOrWhiteSpace(amountColumn) && request.Amount.HasValue)
    {
        columns.Add(amountColumn);
        values.Add("@amount");
        args["amount"] = request.Amount.Value;
    }

    var insertSql = $"""
        INSERT INTO {tables.Mutasi} ({string.Join(", ", columns.Select(SqlName))})
        VALUES ({string.Join(", ", values)})
        """;

    var auditPayload = new
    {
        action = "create_mutasi",
        dryRun,
        request = new { request.VaNo, mutasiId, request.MutasiTanggal, request.MutasiVaDate, request.MutasiVaKet, request.Amount, request.Status, request.MutasiUsedAmount, request.Reason },
        sql = insertSql
    };

    if (dryRun)
    {
        await Audit.WriteAsync(auditPayload);
        return Results.Ok(new { message = "Dry-run tambah mutasi manual.", vaNo = normalized.Full, vaSuffix = normalized.Suffix, mutasiId, sql = insertSql, values = args });
    }

    var affected = await sql.ExecuteAsync(insertSql, args);
    await Audit.WriteAsync(auditPayload);
    return Results.Created($"/api/mutasi?vaNo={normalized.Full}", new { message = "Mutasi manual berhasil ditambahkan.", affected, mutasiId });
});

app.Run();

static List<string> Diagnose(params List<Dictionary<string, object?>>[] rows)
{
    var bottlenecks = new List<string>();
    if (Unavailable(rows[0])) bottlenecks.Add("VA_CKB_TABLE_UNAVAILABLE");
    else if (rows[0].Count == 0) bottlenecks.Add("VA_CKB_NOT_FOUND");
    if (Unavailable(rows[1])) bottlenecks.Add("PEMBELIAN_KIT_TABLE_UNAVAILABLE");
    else if (rows[1].Count == 0) bottlenecks.Add("PEMBELIAN_KIT_NOT_FOUND");
    if (Unavailable(rows[2])) bottlenecks.Add("FMS_MUTASI_TABLE_UNAVAILABLE");
    else if (rows[2].Count == 0) bottlenecks.Add("FMS_MUTASI_NOT_FOUND");
    if (!Unavailable(rows[2]) && rows[2].Count > 0 && !rows[2].Any(row => string.Equals(Convert.ToString(row.GetValueOrDefault("Status")), "Valid", StringComparison.OrdinalIgnoreCase)))
        bottlenecks.Add("FMS_MUTASI_NOT_VALID");
    if (Unavailable(rows[3])) bottlenecks.Add("JOINED_FMS_TABLE_UNAVAILABLE");
    else if (rows[1].Count > 0 && rows[2].Count > 0 && rows[3].Count == 0) bottlenecks.Add("FMS_JOIN_NOT_MATCHED");
    if (Unavailable(rows[4])) bottlenecks.Add("TRX_STATERKIT_TABLE_UNAVAILABLE");
    else if (rows[4].Count == 0) bottlenecks.Add("TRX_STATERKIT_NOT_FOUND");
    if (Unavailable(rows[5])) bottlenecks.Add("TRX_STATERKIT_PAID_TABLE_UNAVAILABLE");
    else if (rows[5].Count == 0) bottlenecks.Add("TRX_STATERKIT_PAID_NOT_FOUND");
    if (rows[5].Any(row => row.TryGetValue("TGL_PROSES", out var value) && value is null)) bottlenecks.Add("PAID_PROCESS_PENDING");
    if (Unavailable(rows[6])) bottlenecks.Add("TBL_STATERKIT_TABLE_UNAVAILABLE");
    else if (rows[6].Count == 0) bottlenecks.Add("TBL_STATERKIT_NOT_FOUND");
    if (Unavailable(rows[7])) bottlenecks.Add("MST_STATERKIT_TABLE_UNAVAILABLE");
    else if (rows[7].Count == 0) bottlenecks.Add("MST_STATERKIT_NOT_FOUND");
    if (bottlenecks.Count == 0) bottlenecks.Add("PAYMENT_MILESTONE_OK");

    return bottlenecks;
}

static bool Unavailable(List<Dictionary<string, object?>> rows)
{
    return rows.Count == 1 && rows[0].ContainsKey("__unavailable");
}

static string SqlName(string name) => $"[{name}]";

public sealed record MutasiCreateRequest(
    string VaNo,
    string? MutasiId,
    DateTime MutasiTanggal,
    DateTime? MutasiVaDate,
    string? MutasiVaKet,
    decimal? Amount,
    string? Status,
    decimal? MutasiUsedAmount,
    string Reason,
    bool? DryRun);

public sealed record VaInput(string Full, string Prefix, string Suffix)
{
    public static VaInput? Normalize(string? value)
    {
        var text = Regex.Replace(value ?? "", "[^0-9]", "");
        if (text.Length < 7) return null;
        return new VaInput(text, text[..^7], text[^7..]);
    }

    public static string? NormalizeSuffix(string? value)
    {
        var text = Regex.Replace(value ?? "", "[^0-9]", "");
        return text.Length == 0 ? null : (text.Length > 7 ? text[^7..] : text);
    }
}

public sealed record TableRefs(
    string TrxVaCkb,
    string PembelianKit,
    string Mutasi,
    string Member,
    string TrxStarterkit,
    string TrxStarterkitPaid,
    string TblStarterkit,
    string MstStarterkit)
{
    public static TableRefs From(IConfiguration configuration)
    {
        string Read(string key, string fallback)
        {
            var value = configuration[$"VaRecon:Tables:{key}"];
            return QuoteMultipartName(string.IsNullOrWhiteSpace(value) ? fallback : value);
        }

        return new TableRefs(
            Read("TrxVaCkb", "DB3iNetworks.dbo.TRX_VA_CKB"),
            Read("PembelianKit", "Car3INetwork.dbo.transaksi_pembelian_kit"),
            Read("Mutasi", "FMS.dbo.Mutasi"),
            Read("Member", "mlmcar.dbo.mmember"),
            Read("TrxStarterkit", "Car3INetwork.dbo.TRX_STATERKIT"),
            Read("TrxStarterkitPaid", "Car3INetwork.dbo.TRX_STATERKIT_PAID"),
            Read("TblStarterkit", "Car3INetwork.dbo.tbl_staterkit"),
            Read("MstStarterkit", "Car3INetwork.dbo.mst_staterkit"));
    }

    private static string QuoteMultipartName(string value)
    {
        var parts = value.Split('.', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        if (parts.Length < 2 || parts.Length > 4 || parts.Any(part => !Regex.IsMatch(part, "^[A-Za-z0-9_]+$")))
        {
            throw new InvalidOperationException($"Konfigurasi nama tabel tidak valid: {value}");
        }

        return string.Join(".", parts.Select(part => $"[{part}]"));
    }
}

public sealed class SqlRunner(IConfiguration configuration)
{
    private string ConnectionString => configuration.GetConnectionString("SqlServer")
        ?? throw new InvalidOperationException("ConnectionStrings:SqlServer belum diset.");

    public async Task<List<Dictionary<string, object?>>> QueryAsync(string sql, Dictionary<string, object?> args)
    {
        await using var connection = new SqlConnection(ConnectionString);
        await using var command = BuildCommand(connection, sql, args);
        await connection.OpenAsync();
        await using var reader = await command.ExecuteReaderAsync();

        var rows = new List<Dictionary<string, object?>>();
        while (await reader.ReadAsync())
        {
            var row = new Dictionary<string, object?>(StringComparer.OrdinalIgnoreCase);
            for (var i = 0; i < reader.FieldCount; i++)
            {
                row[reader.GetName(i)] = reader.IsDBNull(i) ? null : reader.GetValue(i);
            }
            rows.Add(row);
        }

        return rows;
    }

    public async Task<int> ExecuteAsync(string sql, Dictionary<string, object?> args)
    {
        await using var connection = new SqlConnection(ConnectionString);
        await using var command = BuildCommand(connection, sql, args);
        await connection.OpenAsync();
        return await command.ExecuteNonQueryAsync();
    }

    private static SqlCommand BuildCommand(SqlConnection connection, string sql, Dictionary<string, object?> args)
    {
        var command = connection.CreateCommand();
        command.CommandType = CommandType.Text;
        command.CommandText = sql;
        command.CommandTimeout = 60;
        foreach (var (key, value) in args)
        {
            command.Parameters.AddWithValue("@" + key, value ?? DBNull.Value);
        }
        return command;
    }
}

public static class Audit
{
    public static async Task WriteAsync(object payload)
    {
        Directory.CreateDirectory("logs");
        var line = JsonSerializer.Serialize(new { at = DateTimeOffset.Now, payload });
        await File.AppendAllTextAsync(Path.Combine("logs", $"audit-{DateTime.Now:yyyyMMdd}.jsonl"), line + Environment.NewLine);
    }
}
